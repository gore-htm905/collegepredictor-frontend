import React, { useState } from 'react';
import { searchColleges } from '../services/api';
import { sortColleges } from '../utils/sorter';
import Loader from './Loader';
import { Search, GraduationCap, Building2, MapPin, Info } from 'lucide-react';

const CollegeSearch = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [category, setCategory] = useState('OPEN');
    const [percentile, setPercentile] = useState('');
    const [collegeInfo, setCollegeInfo] = useState(null);
    const [branches, setBranches] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const categories = [
        { label: 'OPEN', value: 'OPEN' },
        { label: 'OBC', value: 'OBC' },
        { label: 'SC', value: 'SC' },
        { label: 'ST', value: 'ST' },
        { label: 'VJ / DT', value: 'VJ' },
        { label: 'NT1', value: 'NT1' },
        { label: 'NT2', value: 'NT2' },
        { label: 'NT3', value: 'NT3' },
        { label: 'EWS', value: 'EWS' },
        { label: 'TFWS', value: 'TFWS' }
    ];

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchTerm) {
            setError("Please enter a college name or code.");
            return;
        }

        setLoading(true);
        setError(null);
        setCollegeInfo(null);
        setBranches([]);

        try {
            const response = await searchColleges({
                query: searchTerm,
                category,
                percentile: percentile || undefined
            });

            if (response.success) {
                setCollegeInfo({
                    name: response.collegeName,
                    code: response.collegeCode,
                    city: response.city,
                    region: response.region
                });
                const sortedBranches = sortColleges(response.branches);
                setBranches(sortedBranches);
            } else {
                setError(response.message || "No results found.");
            }
        } catch (err) {
            setError(err || "Failed to fetch college data.");
        } finally {
            setLoading(false);
        }
    };

    const getStatusLabel = (status) => {
        const labels = {
            'SAFE': 'status-safe',
            'MODERATE': 'status-moderate',
            'DREAM': 'status-dream'
        };
        return labels[status?.toUpperCase()] || '';
    };

    return (
        <div className="search-page-container">
            <section className="form-section glass">
                <h2>Search College Cutoffs</h2>
                <form onSubmit={handleSearch} className="predictor-form">
                    <div className="form-grid">
                        <div className="input-field">
                            <label>College Name or Code</label>
                            <div className="search-input-wrapper">
                                <Search size={18} className="input-icon" />
                                <input
                                    type="text"
                                    placeholder="e.g. VJTI or 6006"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="input-field">
                            <label>Category</label>
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                required
                            >
                                {categories.map(cat => (
                                    <option key={cat.value} value={cat.value}>{cat.label}</option>
                                ))}
                            </select>
                        </div>

                        <div className="input-field">
                            <label>Your Percentile (Optional)</label>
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
                        {loading ? "Searching..." : "Search College"}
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
                            <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{collegeInfo.name}</h3>
                            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', color: 'var(--text-dim)', fontSize: '0.9rem' }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Building2 size={16} /> Code: {collegeInfo.code}</span>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><MapPin size={16} /> {collegeInfo.city}, {collegeInfo.region}</span>
                            </div>
                        </div>
                    </div>

                    <div className="table-responsive">
                        <table>
                            <thead>
                                <tr>
                                    <th>Branch Name</th>
                                    <th>Cutoff (Percentile)</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {branches.map((item, idx) => (
                                    <tr key={idx}>
                                        <td>
                                            <div className="college-info">
                                                <strong>{item.branchName}</strong>
                                            </div>
                                        </td>
                                        <td>
                                            <div className="cutoff-val">
                                                <strong>{item.cutoff}</strong>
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
