function Navbar({ activePage, onNavigate, onAddClick }) {
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <div className="brand">
          <span className="brand-mark">HT</span>
          <div>
            <h1 className="brand-title">HackTrack</h1>
            <p className="brand-subtitle">Internships &amp; Hackathons</p>
          </div>
        </div>

        <nav className="nav-links" aria-label="Main navigation">
          <button
            type="button"
            className={`nav-btn ${activePage === 'dashboard' ? 'is-active' : ''}`}
            onClick={() => onNavigate('dashboard')}
          >
            Dashboard
          </button>
          <button
            type="button"
            className={`nav-btn ${activePage === 'applications' ? 'is-active' : ''}`}
            onClick={() => onNavigate('applications')}
          >
            Applications
          </button>
          <button type="button" className="btn btn-primary" onClick={onAddClick}>
            + Add Application
          </button>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
