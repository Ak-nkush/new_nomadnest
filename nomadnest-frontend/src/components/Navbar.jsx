import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import NomadNestLogo from './NomadNestLogo'

export default function Navbar() {
  const { isLoggedIn, logout } = useAuth()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${scrolled
        ? 'bg-cream/90 backdrop-blur-md border-b border-sand-200 py-3'
        : 'bg-transparent py-6'
        }`}
    >
      <nav className="max-w-7xl mx-auto px-6 flex items-center justify-between">
        {/* Logo */}
        <a href="#" className="group">
          <NomadNestLogo className="transition-transform duration-300 group-hover:scale-[1.02]" />
        </a>

        {/* Desktop Links */}
        <div className="hidden md:flex items-center gap-8">
          {['How it Works', 'Features', 'Safety', 'About'].map((link) => (
            <a
              key={link}
              href={`#${link.toLowerCase().replace(/\s+/g, '-')}`}
              className="font-body text-sm font-medium text-forest-700 hover:text-rust-500 transition-colors duration-200 relative group"
            >
              {link}
              <span className="absolute -bottom-0.5 left-0 w-0 h-px bg-rust-500 group-hover:w-full transition-all duration-300" />
            </a>
          ))}
        </div>

        {/* CTA Buttons */}
        {/* Replace with: */}
        <div className="hidden md:flex items-center gap-3">
          {isLoggedIn ? (
            <>
              <Link
                to="/dashboard"
                className="text-sm font-medium font-body text-forest-800 hover:text-rust-500 transition-colors px-4 py-2"
              >
                Dashboard
              </Link>
              <button
                onClick={logout}
                className="text-sm font-medium font-body bg-forest-800 text-cream px-5 py-2.5 rounded-full hover:bg-rust-500 transition-all duration-300 shadow-sm hover:shadow-md"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium font-body text-forest-800 hover:text-rust-500 transition-colors px-4 py-2"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="text-sm font-medium font-body bg-forest-800 text-cream px-5 py-2.5 rounded-full hover:bg-rust-500 transition-all duration-300 shadow-sm hover:shadow-md"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile Hamburger */}
        <button
          className="md:hidden flex flex-col gap-1.5 p-2"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          <span className={`block w-6 h-0.5 bg-forest-800 transition-all duration-300 ${menuOpen ? 'rotate-45 translate-y-2' : ''}`} />
          <span className={`block w-6 h-0.5 bg-forest-800 transition-all duration-300 ${menuOpen ? 'opacity-0' : ''}`} />
          <span className={`block w-6 h-0.5 bg-forest-800 transition-all duration-300 ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
        </button>
      </nav>

      {/* Mobile Menu */}
      <div className={`md:hidden transition-all duration-300 overflow-hidden ${menuOpen ? 'max-h-80 opacity-100' : 'max-h-0 opacity-0'}`}>
        <div className="bg-cream border-t border-sand-200 px-6 py-4 flex flex-col gap-4">
          {['How it Works', 'Features', 'Safety', 'About'].map((link) => (
            <a
              key={link}
              href={`#${link.toLowerCase().replace(/\s+/g, '-')}`}
              className="text-sm font-medium text-forest-700 hover:text-rust-500 transition-colors py-1"
              onClick={() => setMenuOpen(false)}
            >
              {link}
            </a>
          ))}
          <div className="flex gap-3 pt-2 border-t border-sand-200">
            <Link
              to="/login"
              className="text-sm font-medium font-body text-forest-800 hover:text-rust-500 transition-colors px-4 py-2"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="text-sm font-medium font-body bg-forest-800 text-cream px-5 py-2.5 rounded-full hover:bg-rust-500 transition-all duration-300 shadow-sm hover:shadow-md"
            >
              Get Started
            </Link>
          </div>
        </div>
      </div>
    </header>
  )
}
