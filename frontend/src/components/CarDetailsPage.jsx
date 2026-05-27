import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from './AuthContext'
import EditCarModal from './EditCarModal'

const CarDetailsPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const [car, setCar] = useState(null)
  const [images, setImages] = useState([])
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showEditModal, setShowEditModal] = useState(false)

  const canEdit = currentUser && ['manager', 'director', 'developer'].includes(currentUser.role)

  useEffect(() => {
    loadCarDetails()
  }, [id])

  const loadCarDetails = async () => {
    try {
      setLoading(true)
      const carsResponse = await axios.get('http://localhost:3000/api/cars')
      const carData = carsResponse.data.find(c => c.id === parseInt(id))
      
      if (!carData) {
        setError('Автомобиль не найден')
        return
      }
      
      setCar(carData)

      try {
        const imagesResponse = await axios.get(`http://localhost:3000/api/cars/${id}/images`)
        if (imagesResponse.data && imagesResponse.data.length > 0) {
          setImages(imagesResponse.data)
        } else if (carData.image_url) {
          setImages([{ id: 0, url: carData.image_url, is_main: true }])
        }
      } catch (imgErr) {
        if (carData.image_url) {
          setImages([{ id: 0, url: carData.image_url, is_main: true }])
        }
      }
    } catch (err) {
      setError('Ошибка загрузки данных')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const nextImage = () => setCurrentImageIndex(prev => (prev + 1) % images.length)
  const prevImage = () => setCurrentImageIndex(prev => (prev - 1 + images.length) % images.length)

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '60vh',
        fontSize: '1.2rem',
        color: 'var(--text-secondary)'
      }}>
        Загрузка...
      </div>
    )
  }

  if (error || !car) {
    return (
      <div style={{ 
        display: 'flex', 
        flexDirection: 'column',
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '60vh',
        gap: '1rem',
        padding: '2rem'
      }}>
        <p style={{ fontSize: '1.1rem', color: 'var(--danger)' }}>{error || 'Автомобиль не найден'}</p>
        <button className="btn-primary" onClick={() => navigate('/catalog')}>
          Вернуться в каталог
        </button>
      </div>
    )
  }

  const mainImageUrl = images[currentImageIndex]?.url || car.image_url

  return (
    <div style={{ 
      maxWidth: '95vw', 
      margin: '0 auto', 
      padding: '1rem',
      boxSizing: 'border-box',
      width: '100%'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <button 
          onClick={() => navigate('/catalog')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: 'none',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            fontSize: '0.9rem',
            padding: '0.25rem 0',
            transition: 'color 0.2s'
          }}
          onMouseEnter={(e) => e.target.style.color = 'var(--accent)'}
          onMouseLeave={(e) => e.target.style.color = 'var(--text-muted)'}
        >
          ← Назад в каталог
        </button>

        {canEdit && (
          <button 
            onClick={() => setShowEditModal(true)}
            className="btn-primary"
            style={{ fontSize: '0.9rem', padding: '0.5rem 1rem' }}
          >
             Редактировать
          </button>
        )}
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <h1 style={{ fontSize: '1.5rem', margin: '0 0 0.5rem 0', fontWeight: '700' }}>
          {car.brand} {car.model}
        </h1>
        <p style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--accent)', margin: 0 }}>
          {Number(car.price).toLocaleString()} ₽
        </p>
      </div>

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'minmax(0, 1fr) 260px', 
        gap: '1rem',
        alignItems: 'start'
      }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ 
            position: 'relative', 
            borderRadius: '12px', 
            overflow: 'hidden',
            aspectRatio: '16/9',
            background: 'var(--bg-tertiary)'
          }}>
            {mainImageUrl ? (
              <img 
                src={`http://localhost:3000${mainImageUrl}`} 
                alt={`${car.brand} ${car.model}`}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <div style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center',
                height: '100%',
                fontSize: '1rem',
                color: 'var(--text-muted)'
              }}>
                Нет фото
              </div>
            )}

            {images.length > 1 && (
              <>
                <button
                  onClick={prevImage}
                  style={{
                    position: 'absolute',
                    left: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'rgba(0,0,0,0.5)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '50%',
                    width: '32px',
                    height: '32px',
                    cursor: 'pointer',
                    fontSize: '1.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    lineHeight: '1'
                  }}
                >
                  ‹
                </button>
                <button
                  onClick={nextImage}
                  style={{
                    position: 'absolute',
                    right: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'rgba(0,0,0,0.5)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '50%',
                    width: '32px',
                    height: '32px',
                    cursor: 'pointer',
                    fontSize: '1.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    lineHeight: '1'
                  }}
                >
                  ›
                </button>
                
                <div style={{
                  position: 'absolute',
                  bottom: '0.75rem',
                  right: '0.75rem',
                  background: 'rgba(0,0,0,0.7)',
                  color: 'white',
                  padding: '0.25rem 0.5rem',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '0.75rem'
                }}>
                  {currentImageIndex + 1} / {images.length}
                </div>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div style={{ 
              display: 'flex', 
              gap: '0.5rem', 
              marginTop: '0.75rem',
              overflowX: 'auto',
              paddingBottom: '0.25rem'
            }}>
              {images.map((img, index) => (
                <button
                  key={img.id}
                  onClick={() => setCurrentImageIndex(index)}
                  style={{
                    flexShrink: 0,
                    width: '70px',
                    height: '50px',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    border: index === currentImageIndex ? '2px solid var(--accent)' : '2px solid transparent',
                    cursor: 'pointer',
                    padding: 0,
                    opacity: index === currentImageIndex ? 1 : 0.6,
                    transition: 'opacity 0.2s'
                  }}
                >
                  <img 
                    src={`http://localhost:3000${img.url}`} 
                    alt=""
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div style={{ 
          padding: '1rem',
          background: 'var(--bg-secondary)',
          borderRadius: '12px',
          border: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem'
        }}>
          <span className={`status-badge ${car.status}`} style={{ 
            alignSelf: 'flex-start',
            fontSize: '0.75rem',
            padding: '0.3rem 0.7rem'
          }}>
            {car.status === 'available' ? 'В наличии' : 'Продано'}
          </span>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div style={{ padding: '0.6rem', background: 'var(--bg-tertiary)', borderRadius: '8px' }}>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: '0 0 0.2rem 0' }}>Год</p>
              <p style={{ fontSize: '0.9rem', fontWeight: '600', margin: 0 }}>{car.year}</p>
            </div>
            <div style={{ padding: '0.6rem', background: 'var(--bg-tertiary)', borderRadius: '8px' }}>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: '0 0 0.2rem 0' }}>Пробег</p>
              <p style={{ fontSize: '0.9rem', fontWeight: '600', margin: 0 }}>{Number(car.mileage).toLocaleString()} км</p>
            </div>
            <div style={{ padding: '0.6rem', background: 'var(--bg-tertiary)', borderRadius: '8px' }}>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: '0 0 0.2rem 0' }}>Коробка</p>
              <p style={{ fontSize: '0.85rem', fontWeight: '600', margin: 0 }}>Автомат</p>
            </div>
            <div style={{ padding: '0.6rem', background: 'var(--bg-tertiary)', borderRadius: '8px' }}>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: '0 0 0.2rem 0' }}>Двигатель</p>
              <p style={{ fontSize: '0.85rem', fontWeight: '600', margin: 0 }}>1.6 л</p>
            </div>
          </div>

          {car.description && (
            <div>
              <h3 style={{ fontSize: '0.9rem', marginBottom: '0.5rem', fontWeight: '600' }}>Описание</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.4', margin: 0 }}>
                {car.description}
              </p>
            </div>
          )}

          <button 
            className="btn-primary"
            style={{ width: '100%', padding: '0.75rem', marginTop: 'auto', fontSize: '0.9rem' }}
            disabled={car.status !== 'available'}
          >
            {car.status === 'available' ? 'Купить' : 'Продано'}
          </button>
        </div>
      </div>

      {showEditModal && (
        <EditCarModal 
          car={car}
          onClose={() => setShowEditModal(false)}
          onSuccess={() => {
            loadCarDetails() 
            setShowEditModal(false)
          }}
        />
      )}
    </div>
  )
}

export default CarDetailsPage