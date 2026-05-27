import { useState, useEffect } from 'react'
import { useAuth } from './AuthContext'
import axios from 'axios'

const Profile = () => {
  const { currentUser, logout } = useAuth()
  const [purchases, setPurchases] = useState([])
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [avatarError, setAvatarError] = useState(false)
  
  // Состояния для email
  const [email, setEmail] = useState(currentUser?.email || '')
  const [isEditingEmail, setIsEditingEmail] = useState(false)
  const [emailError, setEmailError] = useState('')
  const [savingEmail, setSavingEmail] = useState(false)

  useEffect(() => {
    loadPurchases()
    setEmail(currentUser?.email || '')
  }, [])

  const loadPurchases = async () => {
    try {
      const res = await axios.get('http://localhost:3000/api/profile/purchases', {
        withCredentials: true
      })
      setPurchases(res.data)
    } catch (err) {
      console.error('Ошибка загрузки покупок:', err)
    }
  }

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0]
    
    if (!file) return

    if (!file.type.match('image.*')) {
      setUploadError('Пожалуйста, выберите изображение')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Файл слишком большой (макс. 5MB)')
      return
    }

    try {
      setUploading(true)
      setUploadError('')

      const formData = new FormData()
      formData.append('avatar', file)

      const res = await axios.post('http://localhost:3000/api/profile/avatar', formData, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      setTimeout(() => {
        window.location.reload()
      }, 500)
      
    } catch (err) {
      console.error('Ошибка загрузки аватара:', err)
      setUploadError(err.response?.data?.error || 'Ошибка при загрузке')
    } finally {
      setUploading(false)
    }
  }

  const handleSaveEmail = async () => {
    if (!email) {
      setEmailError('Email не может быть пустым')
      return
    }

    try {
      setSavingEmail(true)
      setEmailError('')

      const res = await axios.put(
        'http://localhost:3000/api/profile/email',
        { email },
        { withCredentials: true }
      )

      setIsEditingEmail(false)
      alert('Email успешно обновлен!')
      
    } catch (err) {
      console.error('Ошибка обновления email:', err)
      setEmailError(err.response?.data?.error || 'Ошибка при сохранении')
    } finally {
      setSavingEmail(false)
    }
  }

  const roleName = {
    'user': 'Пользователь',
    'manager': 'Менеджер',
    'director': 'Генеральный директор',
    'developer': 'Разработчик'
  }[currentUser?.role] || currentUser?.role

  const avatarSrc = currentUser?.avatar_url 
    ? `http://localhost:3000${currentUser.avatar_url}`
    : '/default-avatar.png'

  return (
    <div className="profile-container">
      <div className="profile-header">
        <h2>Личный кабинет</h2>
        <button className="btn-secondary" onClick={logout} style={{ marginLeft: 'auto' }}>
          Выйти
        </button>
      </div>
      
      <div className="profile-avatar-section" style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <img 
            src={avatarError ? '/default-avatar.png' : avatarSrc}
            alt="Аватар" 
            className="profile-avatar"
            style={{
              width: '120px',
              height: '120px',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '3px solid var(--accent)',
              background: 'var(--bg-secondary)'
            }}
            onError={() => setAvatarError(true)}
          />
        </div>
        
        <div style={{ marginTop: '1rem' }}>
          <label 
            htmlFor="avatarInput" 
            className="btn-primary"
            style={{
              cursor: uploading ? 'not-allowed' : 'pointer',
              opacity: uploading ? 0.6 : 1,
              display: 'inline-block',
              padding: '0.5rem 1.5rem'
            }}
          >
            {uploading ? 'Загрузка...' : 'Загрузить аватар'}
            <input 
              type="file" 
              id="avatarInput" 
              accept="image/*" 
              onChange={handleAvatarUpload}
              disabled={uploading}
              style={{ display: 'none' }}
            />
          </label>
        </div>
        
        {uploadError && (
          <p style={{ color: 'var(--danger)', fontSize: '0.875rem', marginTop: '0.5rem' }}>
            {uploadError}
          </p>
        )}
      </div>
      
      <div className="profile-info" style={{ 
        background: 'var(--bg-secondary)',
        padding: '1.5rem',
        borderRadius: 'var(--radius-md)',
        marginBottom: '2rem'
      }}>
        <div style={{ marginBottom: '1rem' }}>
          <p><strong>Логин:</strong> {currentUser?.username}</p>
        </div>
        
        <div style={{ marginBottom: '1rem' }}>
          <p><strong>Email:</strong></p>
          {isEditingEmail ? (
            <div style={{ marginTop: '0.5rem' }}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-primary)',
                  color: 'var(--text-primary)',
                  fontSize: '1rem'
                }}
                disabled={savingEmail}
              />
              {emailError && (
                <p style={{ color: 'var(--danger)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                  {emailError}
                </p>
              )}
              <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem' }}>
                <button 
                  className="btn-primary"
                  onClick={handleSaveEmail}
                  disabled={savingEmail}
                  style={{ fontSize: '0.875rem', padding: '0.4rem 1rem' }}
                >
                  {savingEmail ? 'Сохранение...' : 'Сохранить'}
                </button>
                <button 
                  className="btn-secondary"
                  onClick={() => {
                    setIsEditingEmail(false)
                    setEmail(currentUser?.email || '')
                    setEmailError('')
                  }}
                  disabled={savingEmail}
                  style={{ fontSize: '0.875rem', padding: '0.4rem 1rem' }}
                >
                  Отмена
                </button>
              </div>
            </div>
          ) : (
            <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ color: email ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                {email || 'Не указан'}
              </span>
              <button 
                className="btn-secondary"
                onClick={() => setIsEditingEmail(true)}
                style={{ fontSize: '0.875rem', padding: '0.25rem 0.75rem' }}
              >
                Изменить
              </button>
            </div>
          )}
        </div>
        
        <div>
          <p><strong>Роль:</strong> {roleName}</p>
        </div>
      </div>
      
      <div className="profile-section">
        <h3>История покупок</h3>
        <div className="purchases-list">
          {purchases.length === 0 ? (
            <p className="no-purchases">У вас пока нет покупок</p>
          ) : (
            purchases.map(purchase => (
              <div key={purchase.id} className="purchase-card">
                {purchase.car_image ? (
                  <img 
                    src={`http://localhost:3000${purchase.car_image}`} 
                    alt={`${purchase.brand} ${purchase.model}`}
                    className="purchase-image"
                  />
                ) : (
                  <div className="no-image">Нет фото</div>
                )}
                <div className="purchase-info">
                  <h4>{purchase.brand} {purchase.model}</h4>
                  <p>{purchase.year} г. | {purchase.mileage?.toLocaleString()} км</p>
                  <p className="purchase-price">{Number(purchase.price).toLocaleString()} ₽</p>
                  <p className="purchase-date">
                    {new Date(purchase.purchase_date).toLocaleDateString('ru-RU')}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default Profile