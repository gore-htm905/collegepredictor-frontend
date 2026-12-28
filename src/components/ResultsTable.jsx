import React, { useState } from 'react';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';

const ResultsTable = ({ results, meta }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const filtered = results.filter(
        (item) =>
            (item.instituteName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (item.branch || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (item.choiceCode || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const currentData = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const getStatusLabel = (status) => {
        const labels = {
            SAFE: 'status-safe',
            MODERATE: 'status-moderate',
            DREAM: 'status-dream',
        };
        return labels[status?.toUpperCase()] || '';
    };

    return (
        <div className="results-container">
            <div className="results-header">
                <div className="info">
                    <h3>
                        Matching Colleges
                        {meta && (
                            <span style={{ fontSize: '0.8rem', fontWeight: 400, marginLeft: '0.6rem', opacity: 0.8 }}>
                                ({meta.examType} • {meta.gender} • {meta.academicYear} CAP-{meta.capRound})
                            </span>
                        )}
                    </h3>
                    <p>Total {filtered.length} eligible choice codes found</p>
                    {meta?.disclaimer && (
                        <p style={{ fontSize: '0.78rem', opacity: 0.72, marginTop: '0.2rem' }}>{meta.disclaimer}</p>
                    )}
                </div>
                <div className="search-box">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search college, branch, or choice code..."
                        value={searchTerm}
                        onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setCurrentPage(1);
                        }}
                    />
                </div>
            </div>

            <div className="table-responsive">
                <table>
                    <thead>
                        <tr>
                            <th>Institute Name</th>
                            <th>Location / Region</th>
                            <th>Branch &amp; Choice Code</th>
                            <th>Matched Seat</th>
                            <th>Cutoff</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {currentData.map((item, idx) => (
                            <tr key={item.choiceCode || idx}>
                                <td>
                                    <div className="college-info">
                                        <strong>
                                            {item.instituteName}{' '}
                                            {item.isFemaleOnly && (
                                                <span
                                                    className="badge"
                                                    style={{
                                                        background: 'rgba(236, 72, 153, 0.2)',
                                                        color: '#f472b6',
                                                        border: '1px solid rgba(236, 72, 153, 0.4)',
                                                        fontSize: '0.7rem',
                                                        padding: '2px 6px',
                                                        marginLeft: '4px',
                                                    }}
                                                >
                                                    Women-Only
                                                </span>
                                            )}
                                        </strong>
                                        <span>Code: {item.instituteCode || 'N/A'}</span>
                                    </div>
                                </td>
                                <td>
                                    <div className="location-info">
                                        <strong>{item.city || item.district}</strong>
                                        <span>{item.region}</span>
                                    </div>
                                </td>
                                <td>
                                    <div className="college-info">
                                        <strong>{item.branch}</strong>
                                        <span>Choice: {item.choiceCode || 'N/A'}</span>
                                    </div>
                                </td>
                                <td>
                                    <div className="college-info">
                                        <strong>{item.categoryCode || item.category}</strong>
                                        <span style={{ fontSize: '0.75rem', opacity: 0.8 }}>
                                            {item.seatGenderLabel || ''}
                                            {item.seatLevelLabel ? ` • ${item.seatLevelLabel}` : ''}
                                        </span>
                                    </div>
                                </td>
                                <td>{typeof item.percentile === 'number' ? item.percentile.toFixed(4) : item.percentile}</td>
                                <td>
                                    <span className={`badge ${getStatusLabel(item.status)}`}>{item.status}</span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {totalPages > 1 && (
                <div className="pagination">
                    <button
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage((p) => p - 1)}
                        className="p-btn"
                    >
                        <ChevronLeft size={16} /> Previous
                    </button>
                    <span>
                        Page {currentPage} of {totalPages}
                    </span>
                    <button
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage((p) => p + 1)}
                        className="p-btn"
                    >
                        Next <ChevronRight size={16} />
                    </button>
                </div>
            )}
        </div>
    );
};

export default ResultsTable;
