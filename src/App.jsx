import React, { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import PredictorForm from './components/PredictorForm';
import ResultsTable from './components/ResultsTable';
import Loader from './components/Loader';
import MakeCollegeList from './components/MakeCollegeList';
import CollegeSearch from './components/CollegeSearch';
import { predictColleges } from './services/api';
import { sortColleges } from './utils/sorter';
import './App.css';

const PredictorPage = () => {
    const [formData, setFormData] = useState({
        percentile: '',
        category: '',
        region: 'All Regions',
        preferredBranch: 'All Branches'
      });
      const [results, setResults] = useState([]);
      const [loading, setLoading] = useState(false);
      const [error, setError] = useState(null);
    
      const handlePredict = async (e) => {
        e.preventDefault();
        if (formData.percentile < 0 || formData.percentile > 100) {
          setError("Please enter a valid percentile between 0 and 100.");
          return;
        }
    
        setLoading(true);
        setError(null);
        try {
          const response = await predictColleges(formData);
          if (response.success) {
            const sortedResults = sortColleges(response.data);
            setResults(sortedResults);
          } else {
            setError(response.message || "Failed to fetch predictions.");
          }
        } catch (err) {
          setError(err);
        } finally {
          setLoading(false);
        }
      };

      return (
        <>
            <PredictorForm
                formData={formData}
                setFormData={setFormData}
                onPredict={handlePredict}
                loading={loading}
            />

            {error && (
            <div className="error-alert glass">
                <p>{error}</p>
            </div>
            )}

            {loading && <Loader />}

            {!loading && results.length > 0 && (
            <ResultsTable results={results} />
            )}

            {!loading && results.length === 0 && formData.percentile && !error && (
            <div className="empty-state glass">
                <p>No colleges found matching your search. Try different criteria or branch.</p>
            </div>
            )}
        </>
      );
};

const App = () => {
  return (
    <div className="app-container">
      <Navbar />
      
      <main className="content">
        <Routes>
            <Route path="/" element={<PredictorPage />} />
            <Route path="/search-college" element={<CollegeSearch />} />
            <Route path="/make-list" element={<MakeCollegeList />} />
        </Routes>
      </main>

      <footer className="footer">
        <p>&copy; 2024 <span>MHT-CET Predictor</span>. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default App;
