import { useState, useEffect } from 'react'
import axios from 'axios'

const EditCarModal = ({ car, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    brand: '',
    model: '',
    year: '',
    price: '',
    mileage: '',
    description: '',
    status: 'available'
  })
  const [existingImages, setExistingImages] = useState([])
  const [newImages, setNewImages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (car) {
      setFormData({
        brand: car.brand || '',
        model: car.model || '',
        year: car.year || '',
        price: car.price || '',
        mileage: car.mileage || '',
        description: car.description || '',
        status: car.status || 'available'
      })
      
      if (car.images && car.images.length > 0) {
        setExistingImages(car.images)
      } else if (car.image_url) {
        setExistingImages([{ url: car.image_url, id: car.id }])
      }
    }
  }, [car])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files)
    if (files.length + newImages.length + existingImages.length > 10) {
      setError('Можно загрузить не более 10 фотографий')
      return
    }
    
    const newImageFiles = files.map(file => ({
      file,
      preview: URL.createObjectURL(file)
    }))
    
    setNewImages(prev => [...prev, ...newImageFiles])
    setError('')
  }

  const removeNewImage = (index) => {
    setNewImages(prev => prev.filter((_, i) => i !== index))
  }

  const removeExistingImage = async (imageId) => {
    try {
      await axios.delete(`http://localhost:3000/api/cars/${car.id}/images/${imageId}`, {
        withCredentials: true
      })
      setExistingImages(prev => prev.filter(img => img.id !== imageId))
    } catch (err) {
      setError('Ошибка при удалении фото')
    }
  }

  const setMainImage = async (imageId) => {
    try {
      await axios.patch(`http://localhost:3000/api/cars/${car.id}/images/${imageId}/main`, {}, {
        withCredentials: true
      })
      const image = existingImages.find(img => img.id === imageId)
      setExistingImages(prev => [image, ...prev.filter(img => img.id !== imageId)])
    } catch (err) {
      setError('Ошибка при установке главного фото')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const carData = {
        ...formData,
        price: parseFloat(formData.price),
        year: parseInt(formData.year),
        mileage: parseInt(formData.mileage)
      }

      await axios.put(
        `http://localhost:3000/api/cars/${car.id}`,
        carData,
        { withCredentials: true }
      )

      if (newImages.length > 0) {
        const uploadPromises = newImages.map(async (imageObj) => {
          const formDataImg = new FormData()
          formDataImg.append('image', imageObj.file)
          formDataImg.append('carId', car.id)
          
          await axios.post(
            `http://localhost:3000/api/cars/${car.id}/images`,
            formDataImg,
            {
              withCredentials: true,
              headers: { 'Content-Type': 'multipart/form-data' }
            }
          )
        })
        await Promise.all(uploadPromises)
      }

      onSuccess()
      onClose()
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка при сохранении')
    } finally {
      setLoading(false)
    }
  }

  if (!car) return null

  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '700px' }}>
        <h3>Редактирование автомобиля</h3>
        
        {error && (
          <div className="error-message" style={{ marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="form-group">
              <label>Марка:</label>
              <input type="text" name="brand" value={formData.brand} onChange={handleChange} required placeholder="Например: Toyota" />
            </div>
            <div className="form-group">
              <label>Модель:</label>
              <input type="text" name="model" value={formData.model} onChange={handleChange} required placeholder="Например: Camry" />
            </div>
          </div>

          <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="form-group">
              <label>Год выпуска:</label>
              <input type="number" name="year" value={formData.year} onChange={handleChange} required min="1900" max="2099" placeholder="2023" />
            </div>
            <div className="form-group">
              <label>Пробег (км):</label>
              <input type="number" name="mileage" value={formData.mileage} onChange={handleChange} required min="0" placeholder="50000" />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label>Цена (₽):</label>
            <input type="number" name="price" value={formData.price} onChange={handleChange} required min="0" step="1000" placeholder="1500000" />
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label>Статус:</label>
            <select name="status" value={formData.status} onChange={handleChange} className="form-select">
              <option value="available">В наличии</option>
              <option value="sold">Продано</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label>Фотографии автомобиля:</label>
            
            {existingImages.length > 0 && (
              <div style={{ marginBottom: '1rem' }}>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Текущие фотографии:</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
                  {existingImages.map((img, index) => (
                    <div key={img.id} style={{ position: 'relative', borderRadius: '8px', overflow: 'hidden', aspectRatio: '1' }}>
                      <img src={`http://localhost:3000${img.url}`} alt={`Car ${index + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      {index === 0 && (
                        <span style={{ position: 'absolute', top: '4px', left: '4px', background: 'var(--accent)', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: '600' }}>Главное</span>
                      )}
                      <button type="button" onClick={() => removeExistingImage(img.id)} style={{ position: 'absolute', top: '4px', right: '4px', background: 'rgba(239, 68, 68, 0.9)', color: 'white', border: 'none', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', lineHeight: '1' }} title="Удалить фото">×</button>
                      {index > 0 && (
                        <button type="button" onClick={() => setMainImage(img.id)} style={{ position: 'absolute', bottom: '4px', left: '4px', right: '4px', background: 'rgba(15, 23, 42, 0.8)', color: 'white', border: 'none', borderRadius: '4px', padding: '2px', cursor: 'pointer', fontSize: '0.7rem', fontWeight: '500' }} title="Сделать главным фото">Главное</button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {newImages.length > 0 && (
              <div style={{ marginBottom: '1rem' }}>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Новые фотографии (будут загружены):</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
                  {newImages.map((img, index) => (
                    <div key={index} style={{ position: 'relative', borderRadius: '8px', overflow: 'hidden', aspectRatio: '1' }}>
                      <img src={img.preview} alt={`New ${index + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button type="button" onClick={() => removeNewImage(index)} style={{ position: 'absolute', top: '4px', right: '4px', background: 'rgba(239, 68, 68, 0.9)', color: 'white', border: 'none', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', lineHeight: '1' }} title="Удалить фото">×</button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div 
              className="upload-zone"
              style={{ 
                border: '2px dashed var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: '1.5rem',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s',
                backgroundColor: 'var(--bg-primary)'
              }}
            >
              <input type="file" accept="image/*" multiple onChange={handleImageChange} style={{ display: 'none' }} id="image-upload" />
              <label htmlFor="image-upload" style={{ cursor: 'pointer', display: 'block' }}>
                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}></div>
                <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>Нажмите для загрузки фото</div>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Можно выбрать несколько файлов (макс. 10 фото)</div>
              </label>
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label>Описание:</label>
            <textarea name="description" value={formData.description} onChange={handleChange} rows="4" placeholder="Опишите автомобиль: состояние, комплектация, особенности..." className="form-textarea" />
          </div>

          <div className="modal-buttons" style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '2rem' }}>
            <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>Отмена</button>
            <button type="submit" className="btn-primary" disabled={loading}>{loading ? 'Сохранение...' : 'Сохранить'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default EditCarModal