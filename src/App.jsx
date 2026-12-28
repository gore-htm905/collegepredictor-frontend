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
        examType: 'MHT-CET',
        gender: '',
        percentile: '',
        category: 'OPEN',
        seatLevel: 'ALL',
        region: 'All Regions',
        preferredBranch: 'All Branches',
    });
    const [results, setResults] = useState([]);
    const [meta, setMeta] = useState(null);
    const [hasSearched, setHasSearched] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleFormChange = (nextData) => {
        // Never reuse stale cached results across different examType, gender, category, or seatLevel
        if (
            nextData.examType !== formData.examType ||
            nextData.gender !== formData.gender ||
            nextData.category !== formData.category ||
            nextData.seatLevel !== formData.seatLevel
        ) {
            setResults([]);
            setMeta(null);
            setHasSearched(false);
            setError(null);
        }
        setFormData(nextData);
    };

    const handlePredict = async (e) => {
        e.preventDefault();
        if (!formData.gender) {
            setError('Please select your candidate gender (Male or Female).');
            return;
        }
        const scoreVal = parseFloat(formData.percentile);
        if (Number.isNaN(scoreVal) || scoreVal < 0 || scoreVal > 100) {
            setError('Please enter a valid score/percentile between 0 and 100.');
            return;
        }

        setLoading(true);
        setError(null);
        setResults([]);
        setMeta(null);
        try {
            const payload = {
                examType: formData.examType,
                gender: formData.gender,
                percentile: scoreVal,
                score: scoreVal,
                category: formData.examType === 'MHT-CET' ? formData.category : 'AI',
                seatLevel: formData.examType === 'MHT-CET' ? formData.seatLevel : 'ALL',
                region: formData.region,
                preferredBranch: formData.preferredBranch,
            };
            const response = await predictColleges(payload);
            if (response.success) {
                const sortedResults = sortColleges(response.data);
                setResults(sortedResults);
                setMeta(response.meta || null);
                setHasSearched(true);
            } else {
                setError(response.message || 'Failed to fetch predictions.');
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
                setFormData={handleFormChange}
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
                <ResultsTable results={results} meta={meta} />
            )}

            {!loading && results.length === 0 && hasSearched && !error && (
                <div className="empty-state glass">
                    <p>No eligible colleges found matching your criteria. Try widening your branch, region, or seat-level filters.</p>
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
                <p>
                    &copy; 2026 <span>MHT-CET &amp; JEE College Predictor</span> — Official 2026–27 CAP Round I Data.{' '}
                    <a
                        href="https://fe2026.mahacet.org/StaticPages/HomePage"
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: 'var(--primary, #38bdf8)', textDecoration: 'underline' }}
                    >
                        Official CET Cell Portal
                    </a>
                </p>
                <p style={{ fontSize: '0.8rem', opacity: 0.75, marginTop: '0.35rem' }}>
                    Historical CAP Round I cutoffs are provided for reference only and do not guarantee admission.
                </p>
            </footer>
        </div>
    );
};

export default App;
