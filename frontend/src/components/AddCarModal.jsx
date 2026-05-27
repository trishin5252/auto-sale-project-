import { useState } from 'react'
import axios from 'axios'

const AddCarModal = ({ onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    brand: '',
    model: '',
    year: '',
    price: '',
    mileage: '',
    description: '',
    status: 'available'
  })
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files)
    if (files.length > 10) {
      setError('Можно загрузить не более 10 фотографий')
      return
    }
    
    const imageFiles = files.map(file => ({
      file,
      preview: URL.createObjectURL(file)
    }))
    
    setImages(imageFiles)
    setError('')
  }

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      console.log('Отправка данных:', formData)
      
      const carData = {
        ...formData,
        price: parseFloat(formData.price),
        year: parseInt(formData.year),
        mileage: parseInt(formData.mileage)
      }

      console.log('Преобразованные данные:', carData)

      const response = await axios.post(
        'http://localhost:3000/api/cars',
        carData,
        { withCredentials: true }
      )

      console.log('Ответ сервера:', response)
      
      const newCarId = response.data.car?.id || response.data.id

      if (!newCarId) {
        throw new Error('Сервер не вернул ID созданного автомобиля')
      }

      console.log('ID нового автомобиля:', newCarId)

      if (images.length > 0) {
        console.log(`Загрузка ${images.length} фотографий...`)
        
        const uploadPromises = images.map(async (imageObj) => {
          const formDataImg = new FormData()
          formDataImg.append('image', imageObj.file)
          
          console.log('Загрузка фото...')
          const imgResponse = await axios.post(
            `http://localhost:3000/api/cars/${newCarId}/images`,
            formDataImg,
            {
              withCredentials: true,
              headers: { 'Content-Type': 'multipart/form-data' }
            }
          )
          console.log('Фото загружено:', imgResponse.data)
        })
        
        await Promise.all(uploadPromises)
        console.log('Все фото загружены!')
      }

      console.log('Автомобиль успешно создан!')
      onSuccess()
      onClose()
    } catch (err) {
      console.error('ОШИБКА:', err)
      console.error('Response:', err.response)
      console.error('Response data:', err.response?.data)
      console.error('Message:', err.message)
      
      const errorMessage = err.response?.data?.error || err.message || 'Ошибка при создании автомобиля'
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '700px' }}>
        <h3>Добавление нового автомобиля</h3>
        
        {error && (
          <div className="error-message" style={{ marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="form-group">
              <label>Марка:</label>
              <input type="text" name="brand" value={formData.brand} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Модель:</label>
              <input type="text" name="model" value={formData.model} onChange={handleChange} required />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="form-group">
              <label>Год выпуска:</label>
              <input type="number" name="year" value={formData.year} onChange={handleChange} required min="1900" max="2099" />
            </div>
            <div className="form-group">
              <label>Пробег (км):</label>
              <input type="number" name="mileage" value={formData.mileage} onChange={handleChange} required min="0" />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label>Цена (руб):</label>
            <input type="number" name="price" value={formData.price} onChange={handleChange} required min="0" step="1000" />
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label>Статус:</label>
            <select name="status" value={formData.status} onChange={handleChange}>
              <option value="available">В наличии</option>
              <option value="sold">Продано</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label>Фотографии:</label>
            <div className="upload-zone">
              <input type="file" accept="image/*" multiple onChange={handleImageChange} style={{ display: 'none' }} id="add-image-upload" />
              <label htmlFor="add-image-upload" style={{ cursor: 'pointer', display: 'block' }}>
                <div>Нажмите для загрузки фото (макс. 10)</div>
              </label>
            </div>
            
            {images.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '0.75rem', marginTop: '1rem' }}>
                {images.map((img, index) => (
                  <div key={index} style={{ position: 'relative' }}>
                    <img src={img.preview} alt="" style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '8px' }} />
                    <button type="button" onClick={() => removeImage(index)} style={{ position: 'absolute', top: '4px', right: '4px', background: 'red', color: 'white', border: 'none', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer' }}>x</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label>Описание:</label>
            <textarea name="description" value={formData.description} onChange={handleChange} rows="4" />
          </div>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>Отмена</button>
            <button type="submit" className="btn-primary" disabled={loading}>{loading ? 'Создание...' : 'Создать'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AddCarModal