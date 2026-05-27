import { useState, useEffect } from 'react'
import { useAuth } from './AuthContext'
import CarCard from './CarCard'
import EditCarModal from './EditCarModal'
import AddCarModal from './AddCarModal'  
import axios from 'axios'

const Catalog = () => {
  const [cars, setCars] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingCar, setEditingCar] = useState(null)
  const [showAddModal, setShowAddModal] = useState(false)  
  const { currentUser } = useAuth()

  useEffect(() => {
    loadCars()
  }, [])

  const loadCars = async () => {
    try {
      const response = await axios.get('http://localhost:3000/api/cars')
      setCars(response.data)
    } catch (error) {
      console.error('Ошибка загрузки машин:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (car) => {
    setEditingCar(car)
  }

  const handleCloseModal = () => {
    setEditingCar(null)
  }

  const handleSuccess = () => {
    loadCars() 
  }

  const isAdmin = currentUser && ['manager', 'director', 'developer'].includes(currentUser.role)

  if (loading) return <div className="loading">Загрузка...</div>

  return (
    <div className="catalog-container">
      <div className="catalog-header">
        <h2>Каталог автомобилей</h2>
        {isAdmin && (
          <button 
            className="btn-primary" 
            onClick={() => setShowAddModal(true)}  
          >
            Добавить авто
          </button>
        )}
      </div>

      <div className="cars-grid">
        {cars.map((car) => (
          <CarCard 
            key={car.id} 
            car={car} 
            onRefresh={loadCars}
            onEdit={isAdmin ? handleEdit : undefined}
          />
        ))}
      </div>

      {editingCar && (
        <EditCarModal 
          car={editingCar}
          onClose={handleCloseModal}
          onSuccess={handleSuccess}
        />
      )}

      {showAddModal && (
        <AddCarModal
          onClose={() => setShowAddModal(false)}
          onSuccess={handleSuccess}
        />
      )}
    </div>
  )
}

export default Catalog