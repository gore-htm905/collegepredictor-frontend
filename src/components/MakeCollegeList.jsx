import React, { useState, useEffect } from 'react';
import {
    Search,
    Download,
    Copy,
    Check,
    FileText,
    MapPin,
    BookOpen,
    Percent,
    ClipboardList,
    Trash2,
    History,
    X,
    User,
} from 'lucide-react';
import { generateCompleteCollegeList, getBranches } from '../services/api';
import Loader from './Loader';
import { sortColleges } from '../utils/sorter';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import './MakeCollegeList.css';

const RegionsList = ['Pune', 'Mumbai', 'Nashik', 'Nagpur', 'Amravati', 'Aurangabad'];
const CategoriesList = [
    { label: 'OPEN', value: 'OPEN' },
    { label: 'OBC', value: 'OBC' },
    { label: 'SEBC', value: 'SEBC' },
    { label: 'EWS', value: 'EWS' },
    { label: 'SC', value: 'SC' },
    { label: 'ST', value: 'ST' },
    { label: 'VJ / DT', value: 'VJ' },
    { label: 'NT-B (NT1)', value: 'NT1' },
    { label: 'NT-C (NT2)', value: 'NT2' },
    { label: 'NT-D (NT3)', value: 'NT3' },
    { label: 'TFWS', value: 'TFWS' },
];

const MakeCollegeList = () => {
    const [branches, setBranches] = useState([]);
    const [examType, setExamType] = useState('MHT-CET');
    const [gender, setGender] = useState('');
    const [seatLevel, setSeatLevel] = useState('ALL');
    const [selectedBranches, setSelectedBranches] = useState([]);
    const [selectedRegions, setSelectedRegions] = useState([]);
    const [category, setCategory] = useState('OPEN');
    const [percentile, setPercentile] = useState('');
    const [results, setResults] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [copied, setCopied] = useState(false);
    const [history, setHistory] = useState([]);
    const [showHistory, setShowHistory] = useState(false);
    const [studentName, setStudentName] = useState('');

    const isJee = examType === 'JEE';

    useEffect(() => {
        const fetchBranches = async () => {
            try {
                const data = await getBranches();
                if (data.success) {
                    setBranches(data.data);
                }
            } catch (err) {
                console.error('Failed to fetch branches', err);
            }
        };
        fetchBranches();

        const savedHistory = localStorage.getItem('college_list_history_2026');
        if (savedHistory) {
            try {
                setHistory(JSON.parse(savedHistory));
            } catch {
                localStorage.removeItem('college_list_history_2026');
            }
        }
    }, []);

    const clearStaleResults = () => {
        setResults([]);
        setMeta(null);
        setError(null);
    };

    const handleSubmit = async (e, customData = null) => {
        if (e) e.preventDefault();

        const dataToUse = customData || {
            examType,
            gender,
            seatLevel: isJee ? 'ALL' : seatLevel,
            percentile,
            selectedBranches,
            selectedRegions,
            category: isJee ? 'AI' : category,
        };

        if (!dataToUse.gender) {
            setError('Please select candidate gender (Male or Female).');
            return;
        }
        const scoreVal = parseFloat(dataToUse.percentile);
        if (!dataToUse.percentile || Number.isNaN(scoreVal) || scoreVal < 0 || scoreVal > 100) {
            setError('Please enter a valid score/percentile (0-100).');
            return;
        }
        if (dataToUse.selectedBranches.length === 0) {
            setError('Please select at least one branch.');
            return;
        }
        if (dataToUse.selectedRegions.length === 0) {
            setError('Please select at least one region.');
            return;
        }

        setLoading(true);
        setError(null);
        setResults([]);
        setMeta(null);
        try {
            const response = await generateCompleteCollegeList({
                ...dataToUse,
                score: scoreVal,
                percentile: scoreVal,
            });
            if (response.success) {
                const sortedResults = sortColleges(response.data);
                const reranked = sortedResults.map((item, idx) => ({
                    ...item,
                    rank: idx + 1,
                }));
                setResults(reranked);
                setMeta(response.meta || null);

                if (!customData) {
                    const newHistoryItem = {
                        id: Date.now(),
                        timestamp: new Date().toLocaleString(),
                        ...dataToUse,
                    };
                    const updatedHistory = [newHistoryItem, ...history.slice(0, 19)];
                    setHistory(updatedHistory);
                    localStorage.setItem('college_list_history_2026', JSON.stringify(updatedHistory));
                }
                setShowHistory(false);
            } else {
                setError(response.message || 'Failed to generate list');
            }
        } catch (err) {
            setError(err);
        } finally {
            setLoading(false);
        }
    };

    const toggleBranch = (branch) => {
        setSelectedBranches((prev) =>
            prev.includes(branch) ? prev.filter((b) => b !== branch) : [...prev, branch]
        );
    };

    const toggleRegion = (region) => {
        setSelectedRegions((prev) =>
            prev.includes(region) ? prev.filter((r) => r !== region) : [...prev, region]
        );
    };

    const handleCopy = () => {
        if (results.length === 0) return;
        const text = results
            .map(
                (r) =>
                    `${r.rank}\t${r.choiceCode}\t${r.collegeName}\t${r.region}\t${r.branch}\t${r.categoryCode || r.category}\t${r.seatGenderLabel || ''}\t${r.percentile}`
            )
            .join('\n');
        navigator.clipboard.writeText(
            `Rank\tChoice Code\tCollege Name\tRegion\tBranch\tSeat Code\tSeat Type\tCutoff\n${text}`
        );
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleExportCSV = () => {
        if (results.length === 0) return;
        const headers = ['Rank', 'College Code', 'Choice Code', 'College Name', 'Region', 'Branch', 'Seat Code', 'Seat Type', 'Cutoff', 'Status'];
        const rows = results.map((r) => [
            r.rank,
            r.collegeCode,
            r.choiceCode,
            `"${(r.collegeName || '').replace(/"/g, '""')}"`,
            r.region,
            `"${(r.branch || '').replace(/"/g, '""')}"`,
            r.categoryCode || r.category,
            r.seatGenderLabel || '',
            r.percentile,
            r.status,
        ]);
        const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].map((e) => e.join(',')).join('\n');
        const link = document.createElement('a');
        link.setAttribute('href', encodeURI(csvContent));
        link.setAttribute('download', `college_list_2026_${examType}_${gender}_${percentile}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleExportPDF = () => {
        try {
            if (results.length === 0) return;
            const doc = new jsPDF('p', 'pt', 'a4');

            doc.setFontSize(16);
            doc.text('2026–27 CAP Round I College Option List', 40, 40);
            doc.setFontSize(10);
            doc.text(`Exam: ${examType} | Gender: ${gender} | Score: ${percentile} | Category: ${isJee ? 'AI' : category}`, 40, 58);
            doc.text(`Generated on: ${new Date().toLocaleString()}`, 40, 72);

            const tableColumn = ['Rank', 'Choice Code', 'College Name', 'Region', 'Branch', 'Seat', 'Cutoff'];
            const tableRows = results.map((r) => [
                r.rank || 'N/A',
                r.choiceCode || r.collegeCode || 'N/A',
                r.collegeName || 'N/A',
                r.region || 'N/A',
                r.branch || 'N/A',
                `${r.categoryCode || r.category}`,
                typeof r.percentile === 'number' ? r.percentile.toFixed(4) : r.percentile || 'N/A',
            ]);

            autoTable(doc, {
                head: [tableColumn],
                body: tableRows,
                startY: 90,
                styles: { fontSize: 7 },
                headStyles: { fillColor: [56, 189, 248] },
            });

            doc.save(`college_list_2026_${examType}_${gender}_${percentile || 'export'}.pdf`);
        } catch (err) {
            console.error('PDF Export Error:', err);
            setError('Failed to generate PDF. Please try again.');
        }
    };

    const handleExportExcel = () => {
        if (results.length === 0) return;
        const updatedData = results.map((item) => ({
            'Student Name': studentName || 'N/A',
            Exam: examType,
            Gender: gender,
            Rank: item.rank,
            'Choice Code': item.choiceCode,
            'College Name': item.collegeName,
            Branch: item.branch,
            'Seat Code': item.categoryCode || item.category,
            'Seat Type': item.seatGenderLabel || '',
            'Women-Only': item.isFemaleOnly ? 'Yes' : 'No',
            Cutoff: item.percentile,
            Region: item.region,
            Status: item.status,
        }));

        const worksheet = XLSX.utils.json_to_sheet(updatedData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'College List');

        const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
        const fileData = new Blob([excelBuffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        saveAs(fileData, `${studentName || 'College_List'}_2026_${examType}_${gender}.xlsx`);
    };

    const loadFromHistory = (item) => {
        setExamType(item.examType || 'MHT-CET');
        setGender(item.gender || '');
        setSeatLevel(item.seatLevel || 'ALL');
        setPercentile(item.percentile);
        setSelectedBranches(item.selectedBranches);
        setSelectedRegions(item.selectedRegions);
        setCategory(item.category);
        handleSubmit(null, item);
    };

    const deleteHistoryItem = (id, e) => {
        e.stopPropagation();
        const updatedHistory = history.filter((item) => item.id !== id);
        setHistory(updatedHistory);
        localStorage.setItem('college_list_history_2026', JSON.stringify(updatedHistory));
    };

    const clearAllHistory = () => {
        setHistory([]);
        localStorage.removeItem('college_list_history_2026');
    };

    return (
        <div className="builder-container fade-in">
            <div className="builder-header glass">
                <h2>
                    <ClipboardList className="header-icon" /> 2026–27 College Option List Builder
                </h2>
                <p>Generate a gender- and category-verified CAP Round I option list for MHT-CET or JEE Main.</p>
                <div className="header-actions">
                    <button onClick={() => setShowHistory(!showHistory)} className="history-btn glass">
                        <History size={18} /> {showHistory ? 'Close History' : 'View History'}
                    </button>
                </div>
            </div>

            {showHistory && (
                <div className="history-section glass fade-in">
                    <div className="history-header">
                        <h3>
                            <History size={20} /> Recent Generations
                        </h3>
                        {history.length > 0 && (
                            <button onClick={clearAllHistory} className="clear-all-btn">
                                <Trash2 size={16} /> Clear All
                            </button>
                        )}
                    </div>
                    {history.length === 0 ? (
                        <p className="empty-history">No history found.</p>
                    ) : (
                        <div className="history-list">
                            {history.map((item) => (
                                <div key={item.id} className="history-item glass" onClick={() => loadFromHistory(item)}>
                                    <div className="history-info">
                                        <div className="history-title">
                                            {item.examType} • {item.gender} • {item.percentile}% ({item.category})
                                        </div>
                                        <div className="history-meta">{item.timestamp}</div>
                                        <div className="history-tags">
                                            {item.selectedRegions.map((r) => (
                                                <span key={r} className="tag mini">
                                                    {r}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                    <button onClick={(e) => deleteHistoryItem(item.id, e)} className="delete-item-btn">
                                        <X size={16} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            <form onSubmit={handleSubmit} className="builder-form glass">
                <div className="form-grid">
                    <div className="form-row">
                        <div className="form-group">
                            <label>Entrance Exam</label>
                            <select
                                value={examType}
                                onChange={(e) => {
                                    setExamType(e.target.value);
                                    clearStaleResults();
                                }}
                                className="category-select"
                            >
                                <option value="MHT-CET">MHT-CET (Maharashtra State)</option>
                                <option value="JEE">JEE Main (All India)</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label>
                                <User size={18} /> Candidate Gender
                            </label>
                            <select
                                value={gender}
                                onChange={(e) => {
                                    setGender(e.target.value);
                                    clearStaleResults();
                                }}
                                className="category-select"
                                required
                            >
                                <option value="">Select Gender</option>
                                <option value="MALE">Male</option>
                                <option value="FEMALE">Female</option>
                            </select>
                        </div>
                    </div>

                    <div className="form-group full-width">
                        <label>
                            <BookOpen size={18} /> Select Branches (Multiple)
                        </label>
                        <div className="multi-select-chips">
                            {branches.map((branch) => (
                                <button
                                    key={branch}
                                    type="button"
                                    className={`chip ${selectedBranches.includes(branch) ? 'selected' : ''}`}
                                    onClick={() => toggleBranch(branch)}
                                >
                                    {branch}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="form-group">
                        <label>
                            <MapPin size={18} /> Select Regions
                        </label>
                        <div className="multi-select-chips">
                            {RegionsList.map((region) => (
                                <button
                                    key={region}
                                    type="button"
                                    className={`chip ${selectedRegions.includes(region) ? 'selected' : ''}`}
                                    onClick={() => toggleRegion(region)}
                                >
                                    {region}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="form-row">
                        {!isJee && (
                            <div className="form-group">
                                <label>Category</label>
                                <select
                                    value={category}
                                    onChange={(e) => {
                                        setCategory(e.target.value);
                                        clearStaleResults();
                                    }}
                                    className="category-select"
                                >
                                    {CategoriesList.map((cat) => (
                                        <option key={cat.value} value={cat.value}>
                                            {cat.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {!isJee && (
                            <div className="form-group">
                                <label>Seat Level</label>
                                <select
                                    value={seatLevel}
                                    onChange={(e) => {
                                        setSeatLevel(e.target.value);
                                        clearStaleResults();
                                    }}
                                    className="category-select"
                                >
                                    <option value="ALL">All (H / O / S)</option>
                                    <option value="H">Home Univ (H)</option>
                                    <option value="O">Other Univ (O)</option>
                                    <option value="S">State Level (S)</option>
                                </select>
                            </div>
                        )}

                        <div className="form-group">
                            <label>
                                <Percent size={18} /> {isJee ? 'JEE NTA Score' : 'Percentile'}
                            </label>
                            <input
                                type="number"
                                step="0.0001"
                                placeholder="e.g. 95.5"
                                value={percentile}
                                onChange={(e) => setPercentile(e.target.value)}
                                className="percentile-input"
                            />
                        </div>
                    </div>
                </div>

                <div className="form-group full-width" style={{ marginTop: '1rem' }}>
                    <label>Student Name</label>
                    <input
                        type="text"
                        placeholder="Enter Student Name"
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        className="student-name-input"
                        style={{
                            width: '100%',
                            padding: '0.75rem',
                            borderRadius: '8px',
                            border: '1px solid rgba(255,255,255,0.2)',
                            background: 'rgba(255,255,255,0.05)',
                            color: 'white',
                        }}
                    />
                </div>

                <button type="submit" className="submit-btn" disabled={loading} style={{ marginTop: '1.5rem' }}>
                    {loading ? (
                        <Loader size="small" />
                    ) : (
                        <>
                            <Search size={20} /> Generate College List
                        </>
                    )}
                </button>
            </form>

            {error && <div className="error-alert glass">{error}</div>}

            {results.length > 0 && (
                <div className="results-section fade-in">
                    {studentName && (
                        <h2 className="student-display" style={{ marginBottom: '1.5rem', color: 'var(--primary)' }}>
                            Student: {studentName}
                        </h2>
                    )}
                    <div className="results-actions">
                        <div>
                            <h3>
                                Generated List ({results.length} unique choice codes)
                                {meta && (
                                    <span style={{ fontSize: '0.8rem', fontWeight: 400, marginLeft: '0.5rem', opacity: 0.8 }}>
                                        ({meta.examType} • {meta.gender} • {meta.academicYear} CAP-{meta.capRound})
                                    </span>
                                )}
                            </h3>
                        </div>
                        <div className="action-btns">
                            <button onClick={handleCopy} title="Copy as formatted text" className="action-btn">
                                {copied ? (
                                    <>
                                        <Check size={18} /> Copied
                                    </>
                                ) : (
                                    <>
                                        <Copy size={18} /> Copy
                                    </>
                                )}
                            </button>
                            <button onClick={handleExportExcel} title="Download Excel" className="action-btn excel-btn">
                                <FileText size={18} /> Excel
                            </button>
                            <button onClick={handleExportCSV} title="Download CSV" className="action-btn">
                                <FileText size={18} /> CSV
                            </button>
                            <button onClick={handleExportPDF} title="Download PDF" className="action-btn">
                                <Download size={18} /> PDF
                            </button>
                        </div>
                    </div>

                    <div className="table-container glass">
                        <table className="results-table">
                            <thead>
                                <tr>
                                    <th>Rank</th>
                                    <th>Choice Code</th>
                                    <th>College Name</th>
                                    <th>Region</th>
                                    <th>Branch</th>
                                    <th>Matched Seat</th>
                                    <th>Cutoff</th>
                                </tr>
                            </thead>
                            <tbody>
                                {results.map((item) => (
                                    <tr key={item.choiceCode || `${item.rank}-${item.collegeCode}`}>
                                        <td className="rank-cell">#{item.rank}</td>
                                        <td className="code-cell">{item.choiceCode}</td>
                                        <td className="college-name-cell">
                                            {item.collegeName}{' '}
                                            {item.isFemaleOnly && (
                                                <span style={{ color: '#f472b6', fontSize: '0.72rem', fontWeight: 600 }}>
                                                    [Women-Only]
                                                </span>
                                            )}
                                        </td>
                                        <td>
                                            <span className="region-tag">{item.region}</span>
                                        </td>
                                        <td className="branch-cell">{item.branch}</td>
                                        <td>
                                            <span className="category-tag">{item.categoryCode || item.category}</span>
                                            <div style={{ fontSize: '0.7rem', opacity: 0.75 }}>{item.seatGenderLabel}</div>
                                        </td>
                                        <td className="percentile-cell">
                                            {typeof item.percentile === 'number' ? item.percentile.toFixed(4) : item.percentile}%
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

export default MakeCollegeList;
