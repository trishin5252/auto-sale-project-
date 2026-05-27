import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from './AuthContext'
import axios from 'axios'

const CarCard = ({ car, onRefresh }) => {
  const { currentUser } = useAuth()
  const navigate = useNavigate()
  const [status, setStatus] = useState(car.status)

  const handleBuy = async () => {
    try {
      await axios.post(`http://localhost:3000/api/cars/${car.id}/buy`, {}, { withCredentials: true })
      setStatus('sold')
      onRefresh()
      alert('Автомобиль куплен!')
    } catch (error) {
      alert('Ошибка при покупке: ' + (error.response?.data?.error || error.message))
    }
  }

  const handleCardClick = () => {
    navigate(`/car/${car.id}`)
  }

  return (
    <div className="car-card">
      <div 
        className="car-image" 
        onClick={handleCardClick}
        style={{ cursor: 'pointer' }}
      >
        {car.image_url ? (
          <img src={`http://localhost:3000${car.image_url}`} alt={car.model} />
        ) : (
          <div className="no-image">Нет фото</div>
        )}
      </div>
      
      <div className="car-info">
        <h3 
          onClick={handleCardClick}
          style={{ cursor: 'pointer' }}
        >
          {car.brand} {car.model}
        </h3>
        <p className="car-year">{car.year} г. | {car.mileage.toLocaleString()} км</p>
        <p className="car-price">{Number(car.price).toLocaleString()} ₽</p>
        
        <span className={`status-badge ${status}`}>
          {status === 'available' ? 'В наличии' : 'Продано'}
        </span>

        {car.description && <p className="car-desc">{car.description}</p>}

        {status === 'available' && (
          <button className="btn-buy" onClick={handleBuy}>Купить</button>
        )}
      </div>
    </div>
  )
}

export default CarCard