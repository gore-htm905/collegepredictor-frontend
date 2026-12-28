import React, { useState } from 'react';
import { searchColleges } from '../services/api';
import { sortColleges } from '../utils/sorter';
import Loader from './Loader';
import { Search, Building2, MapPin } from 'lucide-react';

const CollegeSearch = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [examType, setExamType] = useState('MHT-CET');
    const [gender, setGender] = useState('');
    const [category, setCategory] = useState('OPEN');
    const [percentile, setPercentile] = useState('');
    const [collegeInfo, setCollegeInfo] = useState(null);
    const [branches, setBranches] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const isJee = examType === 'JEE';

    const categories = [
        { label: 'OPEN', value: 'OPEN' },
        { label: 'OBC', value: 'OBC' },
        { label: 'SEBC', value: 'SEBC' },
        { label: 'SC', value: 'SC' },
        { label: 'ST', value: 'ST' },
        { label: 'VJ / DT', value: 'VJ' },
        { label: 'NT-B (NT1)', value: 'NT1' },
        { label: 'NT-C (NT2)', value: 'NT2' },
        { label: 'NT-D (NT3)', value: 'NT3' },
        { label: 'EWS', value: 'EWS' },
        { label: 'TFWS', value: 'TFWS' },
    ];

    const clearResults = () => {
        setCollegeInfo(null);
        setBranches([]);
        setError(null);
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchTerm.trim()) {
            setError('Please enter a college name or code.');
            return;
        }

        setLoading(true);
        setError(null);
        setCollegeInfo(null);
        setBranches([]);

        try {
            const response = await searchColleges({
                query: searchTerm.trim(),
                examType,
                gender: gender || undefined,
                category: isJee ? undefined : category,
                percentile: percentile || undefined,
            });

            if (response.success) {
                setCollegeInfo({
                    name: response.collegeName,
                    code: response.collegeCode,
                    city: response.city,
                    region: response.region,
                    isFemaleOnlyCollege: response.isFemaleOnlyCollege,
                    academicYear: response.academicYear,
                    capRound: response.capRound,
                });
                setBranches(sortColleges(response.branches));
            } else {
                setError(response.message || 'No results found.');
            }
        } catch (err) {
            setError(err || 'Failed to fetch college data.');
        } finally {
            setLoading(false);
        }
    };

    const getStatusLabel = (status) => {
        const labels = {
            SAFE: 'status-safe',
            MODERATE: 'status-moderate',
            DREAM: 'status-dream',
        };
        return labels[status?.toUpperCase()] || '';
    };

    return (
        <div className="search-page-container">
            <section className="form-section glass">
                <h2>Search 2026–27 CAP Round I College Cutoffs</h2>
                <form onSubmit={handleSearch} className="predictor-form">
                    <div className="form-grid">
                        <div className="input-field">
                            <label>College Name or Code</label>
                            <div className="search-input-wrapper">
                                <Search size={18} className="input-icon" />
                                <input
                                    type="text"
                                    placeholder="e.g. VJTI or 03012 or 06276"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="input-field">
                            <label>Entrance Exam</label>
                            <select
                                value={examType}
                                onChange={(e) => {
                                    setExamType(e.target.value);
                                    clearResults();
                                }}
                            >
                                <option value="MHT-CET">MHT-CET</option>
                                <option value="JEE">JEE Main (All India)</option>
                            </select>
                        </div>

                        <div className="input-field">
                            <label>Candidate Gender (Optional)</label>
                            <select
                                value={gender}
                                onChange={(e) => {
                                    setGender(e.target.value);
                                    clearResults();
                                }}
                            >
                                <option value="">All Seats</option>
                                <option value="MALE">Male</option>
                                <option value="FEMALE">Female</option>
                            </select>
                        </div>

                        {!isJee && (
                            <div className="input-field">
                                <label>Category</label>
                                <select
                                    value={category}
                                    onChange={(e) => {
                                        setCategory(e.target.value);
                                        clearResults();
                                    }}
                                    required
                                >
                                    {categories.map((cat) => (
                                        <option key={cat.value} value={cat.value}>
                                            {cat.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className="input-field">
                            <label>{isJee ? 'Your JEE Score (Optional)' : 'Your Percentile (Optional)'}</label>
                            <input
                                type="number"
                                step="0.0000001"
                                max="100"
                                min="0"
                                placeholder="To see Safe/Moderate/Dream"
                                value={percentile}
                                onChange={(e) => setPercentile(e.target.value)}
                            />
                        </div>
                    </div>

                    <button type="submit" className="submit-btn" disabled={loading}>
                        {loading ? 'Searching...' : 'Search College'}
                    </button>
                </form>
            </section>

            {error && (
                <div className="error-alert glass">
                    <p>{error}</p>
                </div>
            )}

            {loading && <Loader />}

            {!loading && collegeInfo && (
                <div className="results-container glass mt-4">
                    <div className="results-header">
                        <div className="info" style={{ textAlign: 'left' }}>
                            <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>
                                {collegeInfo.name}{' '}
                                {collegeInfo.isFemaleOnlyCollege && (
                                    <span
                                        className="badge"
                                        style={{
                                            background: 'rgba(236, 72, 153, 0.2)',
                                            color: '#f472b6',
                                            border: '1px solid rgba(236, 72, 153, 0.4)',
                                            fontSize: '0.75rem',
                                            marginLeft: '0.5rem',
                                        }}
                                    >
                                        Women-Only College
                                    </span>
                                )}
                            </h3>
                            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', color: 'var(--text-dim)', fontSize: '0.9rem' }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                    <Building2 size={16} /> Code: {collegeInfo.code}
                                </span>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                    <MapPin size={16} /> {collegeInfo.city}, {collegeInfo.region}
                                </span>
                                <span>
                                    {collegeInfo.academicYear} CAP Round {collegeInfo.capRound}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="table-responsive">
                        <table>
                            <thead>
                                <tr>
                                    <th>Branch &amp; Choice Code</th>
                                    <th>Matched Seat</th>
                                    <th>Cutoff ({isJee ? 'JEE Score' : 'Percentile'})</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {branches.map((item, idx) => (
                                    <tr key={item.choiceCode || idx}>
                                        <td>
                                            <div className="college-info">
                                                <strong>
                                                    {item.branchName}{' '}
                                                    {item.isFemaleOnly && (
                                                        <span style={{ color: '#f472b6', fontSize: '0.75rem' }}>
                                                            (Female-Only)
                                                        </span>
                                                    )}
                                                </strong>
                                                <span>Choice: {item.choiceCode}</span>
                                            </div>
                                        </td>
                                        <td>
                                            <div className="college-info">
                                                <strong>{item.categoryCode || item.meritExam}</strong>
                                                <span style={{ fontSize: '0.75rem', opacity: 0.8 }}>
                                                    {item.seatGenderLabel}
                                                </span>
                                            </div>
                                        </td>
                                        <td>
                                            <div className="cutoff-val">
                                                <strong>
                                                    {typeof item.cutoff === 'number' ? item.cutoff.toFixed(4) : item.cutoff}
                                                </strong>
                                            </div>
                                        </td>
                                        <td>
                                            {item.status ? (
                                                <span className={`badge ${getStatusLabel(item.status)}`}>
                                                    {item.status}
                                                </span>
                                            ) : (
                                                <span className="badge status-none">Not Applicable</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CollegeSearch;
