import { useState, useEffect } from 'react'
import { useAuth } from './AuthContext'
import axios from 'axios'

const AdminPanel = () => {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [banModal, setBanModal] = useState({ open: false, userId: null, username: '' })
  const [banReason, setBanReason] = useState('')
  const [banDays, setBanDays] = useState('')
  const { currentUser } = useAuth()

  useEffect(() => {
    loadUsers()
  }, [])

  const loadUsers = async () => {
    try {
      const res = await axios.get('http://localhost:3000/api/admin/users', {
        withCredentials: true
      })
      setUsers(res.data)
    } catch (err) {
      console.error('Ошибка загрузки пользователей:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleBan = async () => {
    try {
      const days = banDays ? parseInt(banDays) : null
      await axios.post(
        `http://localhost:3000/api/admin/users/ban/${banModal.userId}`,
        { reason: banReason, days },
        { withCredentials: true }
      )
      setBanModal({ open: false, userId: null, username: '' })
      setBanReason('')
      setBanDays('')
      loadUsers()
      alert('Пользователь заблокирован')
    } catch (err) {
      alert('Ошибка: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleUnban = async (userId) => {
    try {
      await axios.post(`http://localhost:3000/api/admin/users/unban/${userId}`, {}, { withCredentials: true })
      loadUsers()
    } catch (err) {
      alert('Ошибка')
    }
  }

  const handleDelete = async (userId) => {
    if (!confirm('Точно удалить?')) return
    try {
      await axios.delete(`http://localhost:3000/api/admin/users/${userId}`, { withCredentials: true })
      loadUsers()
    } catch (err) {
      alert('Ошибка')
    }
  }

  const handleChangeRole = async (userId, newRoleId) => {
    try {
      await axios.post(`http://localhost:3000/api/admin/users/role/${userId}`, { roleId: parseInt(newRoleId) }, { withCredentials: true })
      loadUsers()
    } catch (err) {
      alert('Ошибка')
    }
  }

  const openBanModal = (user) => {
    setBanModal({ open: true, userId: user.id, username: user.username })
    setBanReason('')
    setBanDays('')
  }

  const closeBanModal = () => {
    setBanModal({ open: false, userId: null, username: '' })
  }

  const getRoleName = (role) => {
    const names = { user: 'Пользователь', manager: 'Менеджер', director: 'Генеральный директор', developer: 'Разработчик' }
    return names[role] || role
  }

  if (loading) return <div className="loading">Загрузка...</div>

  return (
    <div className="admin-panel">
      <h2>Панель управления пользователями</h2>
      <div className="users-list">
        {users.map(user => {
          const isMe = user.id === currentUser.id
          const isTargetDeveloper = user.role === 'developer'
          const isTargetDirector = user.role === 'director'
          
          const canManage = !isMe && (
            currentUser.role === 'developer' || 
            (currentUser.role === 'director' && !isTargetDirector && !isTargetDeveloper)
          )

          const roleOptions = currentUser.role === 'developer' ? (
            <>
              <option value="1">Пользователь</option>
              <option value="2">Менеджер</option>
              <option value="3">Генеральный директор</option>
            </>
          ) : (
            <>
              <option value="1">Пользователь</option>
              <option value="2">Менеджер</option>
            </>
          )

          const roleToNum = { user: 1, manager: 2, director: 3, developer: 4 }

          return (
            <div key={user.id} className={`user-card ${user.is_banned ? 'banned' : ''}`}>
              <div className="user-info">
                <h3>{user.username}</h3>
                <p>Email: {user.email}</p>
                <p>Роль: {getRoleName(user.role)}</p>
                <p>Статус: {user.is_banned ? 'Заблокирован' : 'Активен'}</p>
              </div>
              
              <div className="user-actions">
                {canManage && (
                  <>
                    <div className="role-change">
                      <label>Роль:</label>
                      <select 
                        value={roleToNum[user.role]} 
                        onChange={(e) => handleChangeRole(user.id, e.target.value)}
                        disabled={user.is_banned}
                      >
                        {roleOptions}
                      </select>
                    </div>
                    
                    {!user.is_banned ? (
                      <button className="btn-danger" onClick={() => openBanModal(user)}>
                        Заблокировать
                      </button>
                    ) : (
                      <button className="btn-success" onClick={() => handleUnban(user.id)}>
                        Разблокировать
                      </button>
                    )}
                    
                    <button className="btn-danger" onClick={() => handleDelete(user.id)}>
                      Удалить
                    </button>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {banModal.open && (
        <div className="modal" onClick={closeBanModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Блокировка: {banModal.username}</h3>
            <div className="form-group">
              <label>Причина:</label>
              <textarea value={banReason} onChange={(e) => setBanReason(e.target.value)} rows="3" />
            </div>
            <div className="form-group">
              <label>Дней (пусто = навсегда):</label>
              <input type="number" value={banDays} onChange={(e) => setBanDays(e.target.value)} />
            </div>
            <div className="modal-buttons">
              <button className="btn-secondary" onClick={closeBanModal}>Отмена</button>
              <button className="btn-danger" onClick={handleBan}>Бан</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminPanel