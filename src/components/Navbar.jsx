import React from 'react';
import { NavLink } from 'react-router-dom';
import { GraduationCap, ClipboardList, MapPin, Search } from 'lucide-react';
import './Navbar.css';

const Navbar = () => {
  return (
    <nav className="navbar glass">
      <div className="navbar-container">
        <div className="navbar-logo">
          <GraduationCap size={32} className="navbar-icon-main" />
          <span>MHT-CET <span className="highlight">Predictor</span></span>
        </div>
        <div className="navbar-links">
          <NavLink 
            to="/" 
            className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
            end
          >
            <ClipboardList size={18} />
            College Predictor
          </NavLink>
          <NavLink 
            to="/search-college" 
            className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
          >
            <Search size={18} />
            Search College
          </NavLink>
          <NavLink 
            to="/make-list" 
            className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
          >
            <MapPin size={18} />
            Make College List
          </NavLink>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
