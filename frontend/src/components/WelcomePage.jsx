import { useNavigate } from 'react-router-dom'

const WelcomePage = () => {
  const navigate = useNavigate()

  return (
    <div className="welcome-page">
      <section className="hero-section">
        <h1>AutoSale</h1>
        <h2>Найдите автомобиль своей мечты</h2>
        <p>Более 10 лет на рынке автомобилей с пробегом. Гарантия качества и прозрачная история каждого автомобиля.</p>
        <div className="hero-buttons">
          <button className="btn-primary btn-large" onClick={() => navigate('/catalog')}>
            Смотреть каталог
          </button>
          <button className="btn-outline btn-large" onClick={() => navigate('/register')}>
            Стать клиентом
          </button>
        </div>
      </section>

      <section className="features-section">
        <h2>Почему выбирают нас</h2>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/>
                <circle cx="6.5" cy="16.5" r="2.5"/>
                <circle cx="16.5" cy="16.5" r="2.5"/>
              </svg>
            </div>
            <h3>Более 500 автомобилей</h3>
            <p>Широкий выбор проверенных автомобилей с пробегом от эконом до премиум класса</p>
          </div>
          
          <div className="feature-card">
            <div className="feature-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
            </div>
            <h3>Гарантия качества</h3>
            <p>Каждый автомобиль проходит полную техническую диагностику и юридическую проверку</p>
          </div>
          
          <div className="feature-card">
            <div className="feature-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23"/>
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
              </svg>
            </div>
            <h3>Выгодные условия</h3>
            <p>Конкурентные цены, возможность trade-in и помощь в оформлении кредита</p>
          </div>
          
          <div className="feature-card">
            <div className="feature-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
                <polyline points="10 9 9 9 8 9"/>
              </svg>
            </div>
            <h3>Прозрачная история</h3>
            <p>Полная информация о пробеге, обслуживании и количестве владельцев</p>
          </div>
        </div>
      </section>

      <section className="stats-section">
        <div className="stats-container">
          <div className="stat-item">
            <div className="stat-number">10+</div>
            <div className="stat-label">Лет на рынке</div>
          </div>
          <div className="stat-item">
            <div className="stat-number">5000+</div>
            <div className="stat-label">Проданных авто</div>
          </div>
          <div className="stat-item">
            <div className="stat-number">98%</div>
            <div className="stat-label">Довольных клиентов</div>
          </div>
          <div className="stat-item">
            <div className="stat-number">24/7</div>
            <div className="stat-label">Поддержка клиентов</div>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <h2>Готовы найти свой автомобиль?</h2>
        <p>Зарегистрируйтесь прямо сейчас и получите доступ к полному каталогу автомобилей</p>
        <button className="btn-primary btn-large" onClick={() => navigate('/register')}>
          Начать сейчас
        </button>
      </section>
    </div>
  )
}

export default WelcomePage