import React, { useState, useEffect } from 'react';
import { Search, Download, Copy, Check, FileText, MapPin, BookOpen, Percent, ClipboardList, Trash2, History, X, User } from 'lucide-react';
import { generateCompleteCollegeList, getBranches } from '../services/api';
import Loader from './Loader';
import { sortColleges } from '../utils/sorter';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import './MakeCollegeList.css';

const RegionsList = ['Pune', 'Mumbai', 'Vidarbha'];
const CategoriesList = ['OPEN', 'OBC', 'EWS', 'SC', 'ST', 'NT', 'VJ', 'TFWS'];

const MakeCollegeList = () => {
    const [branches, setBranches] = useState([]);
    const [selectedBranches, setSelectedBranches] = useState([]);
    const [selectedRegions, setSelectedRegions] = useState([]);
    const [category, setCategory] = useState('OPEN');
    const [percentile, setPercentile] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [copied, setCopied] = useState(false);
    const [history, setHistory] = useState([]);
    const [showHistory, setShowHistory] = useState(false);
    const [studentName, setStudentName] = useState("");

    useEffect(() => {
        const fetchBranches = async () => {
            try {
                const data = await getBranches();
                if (data.success) {
                    setBranches(data.data);
                }
            } catch (err) {
                console.error("Failed to fetch branches", err);
            }
        };
        fetchBranches();

        // Load history from LocalStorage
        const savedHistory = localStorage.getItem('college_list_history');
        if (savedHistory) {
            setHistory(JSON.parse(savedHistory));
        }
    }, []);

    const handleSubmit = async (e, customData = null) => {
        if (e) e.preventDefault();
        
        const dataToUse = customData || {
            percentile,
            selectedBranches,
            selectedRegions,
            category
        };

        if (!dataToUse.percentile || isNaN(dataToUse.percentile) || dataToUse.percentile < 0 || dataToUse.percentile > 100) {
            setError("Please enter a valid percentile (0-100)");
            return;
        }
        if (dataToUse.selectedBranches.length === 0) {
            setError("Please select at least one branch");
            return;
        }
        if (dataToUse.selectedRegions.length === 0) {
            setError("Please select at least one region");
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const response = await generateCompleteCollegeList(dataToUse);
            if (response.success) {
                const sortedResults = sortColleges(response.data);
                // Update rank to match sorted order
                const reranked = sortedResults.map((item, idx) => ({
                    ...item,
                    rank: idx + 1
                }));
                setResults(reranked);
                
                // Add to history if it's a new search
                if (!customData) {
                    const newHistoryItem = {
                        id: Date.now(),
                        timestamp: new Date().toLocaleString(),
                        ...dataToUse
                    };
                    const updatedHistory = [newHistoryItem, ...history.slice(0, 19)]; // Keep last 20
                    setHistory(updatedHistory);
                    localStorage.setItem('college_list_history', JSON.stringify(updatedHistory));
                }
                setShowHistory(false);
            } else {
                setError(response.message || "Failed to generate list");
            }
        } catch (err) {
            setError(err);
        } finally {
            setLoading(false);
        }
    };

    const toggleBranch = (branch) => {
        setSelectedBranches(prev => 
            prev.includes(branch) ? prev.filter(b => b !== branch) : [...prev, branch]
        );
    };

    const toggleRegion = (region) => {
        setSelectedRegions(prev => 
            prev.includes(region) ? prev.filter(r => r !== region) : [...prev, region]
        );
    };

    const handleCopy = () => {
        if (results.length === 0) return;
        const text = results.map(r => `${r.rank}\t${r.collegeCode}\t${r.collegeName}\t${r.region}\t${r.branch}\t${r.category}\t${r.percentile}`).join('\n');
        navigator.clipboard.writeText(`Rank\tCode\tCollege Name\tRegion\tBranch\tCategory\tPercentile\n${text}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleExportCSV = () => {
        if (results.length === 0) return;
        const headers = ["Rank", "College Code", "College Name", "Region", "Branch", "Category", "Percentile", "Range"];
        const rows = results.map(r => [r.rank, r.collegeCode, `"${r.collegeName}"`, r.region, r.branch, r.category, r.percentile, r.percentileRange]);
        const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].map(e => e.join(",")).join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `college_list_${percentile}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleExportPDF = () => {
        try {
            if (results.length === 0) return;
            const doc = new jsPDF('p', 'pt', 'a4');
            
            doc.setFontSize(18);
            doc.text("Complete College List", 40, 40);
            doc.setFontSize(12);
            doc.text(`Percentile: ${percentile} | Category: ${category}`, 40, 60);
            doc.text(`Generated on: ${new Date().toLocaleString()}`, 40, 75);

            const tableColumn = ["Rank", "Code", "College Name", "Region", "Branch", "Cat", "Perc"];
            const tableRows = results.map(r => [
                r.rank || 'N/A',
                r.collegeCode || 'N/A',
                r.collegeName || 'N/A',
                r.region || 'N/A',
                r.branch || 'N/A',
                r.category || 'N/A',
                typeof r.percentile === 'number' ? r.percentile.toFixed(2) : (r.percentile || 'N/A')
            ]);

            autoTable(doc, {
                head: [tableColumn],
                body: tableRows,
                startY: 95,
                styles: { fontSize: 8 },
                headStyles: { fillColor: [56, 189, 248] },
            });

            doc.save(`college_list_${percentile || 'export'}.pdf`);
        } catch (err) {
            console.error("PDF Export Error:", err);
            setError("Failed to generate PDF. Please try again.");
        }
    };
    
    const handleExportExcel = () => {
        if (results.length === 0) return;
        
        const updatedData = results.map((item) => ({
            "Student Name": studentName || "N/A",
            "Rank": item.rank,
            "College Name": item.collegeName,
            "Branch": item.branch,
            "Percentile": item.percentile,
            "Category": item.category,
            "Region": item.region
        }));

        const worksheet = XLSX.utils.json_to_sheet(updatedData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "College List");

        const excelBuffer = XLSX.write(workbook, {
            bookType: "xlsx",
            type: "array",
        });

        const fileData = new Blob([excelBuffer], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });

        saveAs(fileData, `${studentName || "College_List"}.xlsx`);
    };

    const loadFromHistory = (item) => {
        setPercentile(item.percentile);
        setSelectedBranches(item.selectedBranches);
        setSelectedRegions(item.selectedRegions);
        setCategory(item.category);
        handleSubmit(null, item);
    };

    const deleteHistoryItem = (id, e) => {
        e.stopPropagation();
        const updatedHistory = history.filter(item => item.id !== id);
        setHistory(updatedHistory);
        localStorage.setItem('college_list_history', JSON.stringify(updatedHistory));
    };

    const clearAllHistory = () => {
        setHistory([]);
        localStorage.removeItem('college_list_history');
    };

    return (
        <div className="builder-container fade-in">
            <div className="builder-header glass">
                <h2><ClipboardList className="header-icon" /> Complete College List Builder</h2>
                <p>Generate a comprehensive list of colleges tailored to your branch and region preferences.</p>
                <div className="header-actions">
                    <button onClick={() => setShowHistory(!showHistory)} className="history-btn glass">
                        <History size={18} /> {showHistory ? 'Close History' : 'View History'}
                    </button>
                </div>
            </div>

            {showHistory && (
                <div className="history-section glass fade-in">
                    <div className="history-header">
                        <h3><History size={20} /> Recent Generations</h3>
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
                            {history.map(item => (
                                <div key={item.id} className="history-item glass" onClick={() => loadFromHistory(item)}>
                                    <div className="history-info">
                                        <div className="history-title">{item.percentile}% - {item.category}</div>
                                        <div className="history-meta">{item.timestamp}</div>
                                        <div className="history-tags">
                                            {item.selectedRegions.map(r => <span key={r} className="tag mini">{r}</span>)}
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
                    <div className="form-group full-width">
                        <label><BookOpen size={18} /> Select Branches (Multiple)</label>
                        <div className="multi-select-chips">
                            {branches.map(branch => (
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
                        <label><MapPin size={18} /> Select Regions</label>
                        <div className="multi-select-chips">
                            {RegionsList.map(region => (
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
                        <div className="form-group">
                            <label><User size={18} /> Category</label>
                            <select 
                                value={category} 
                                onChange={(e) => setCategory(e.target.value)}
                                className="category-select"
                            >
                                {CategoriesList.map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label><Percent size={18} /> Percentile</label>
                            <input
                                type="number"
                                step="0.0001"
                                placeholder="e.g. 95.5"
                                value={percentile}
                                onChange={(e) => setPercentile(e.target.value)}
                                className="percentile-input"
                            />
                            <small className="hint">Range: {percentile ? `${Math.min(100, parseFloat(percentile) + 5)}% - ${Math.max(0, parseFloat(percentile) - 5)}%` : '±5% range'}</small>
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
                            color: 'white'
                        }}
                    />
                </div>

                <button type="submit" className="submit-btn" disabled={loading} style={{ marginTop: '1.5rem' }}>
                    {loading ? <Loader size="small" /> : <><Search size={20} /> Generate College List</>}
                </button>
            </form>

            {error && <div className="error-alert glass">{error}</div>}

            {results.length > 0 && (
                <div className="results-section fade-in">
                    {studentName && <h2 className="student-display" style={{ marginBottom: '1.5rem', color: 'var(--primary)' }}>Student: {studentName}</h2>}
                    <div className="results-actions">
                        <h3>Generated List ({results.length} unique colleges)</h3>
                        <div className="action-btns">
                            <button onClick={handleCopy} title="Copy as formatted text" className="action-btn">
                                {copied ? <><Check size={18} /> Copied</> : <><Copy size={18} /> Copy</>}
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
                                    <th>Code</th>
                                    <th>College Name</th>
                                    <th>Region</th>
                                    <th>Branch</th>
                                    <th>Category</th>
                                    <th>Percentile</th>
                                </tr>
                            </thead>
                            <tbody>
                                {results.map((item) => (
                                    <tr key={`${item.rank}-${item.collegeCode}-${item.branch}`}>
                                        <td className="rank-cell">#{item.rank}</td>
                                        <td className="code-cell">{item.collegeCode}</td>
                                        <td className="college-name-cell">{item.collegeName}</td>
                                        <td><span className="region-tag">{item.region}</span></td>
                                        <td className="branch-cell">{item.branch}</td>
                                        <td><span className="category-tag">{item.category}</span></td>
                                        <td className="percentile-cell">{item.percentile.toFixed(4)}%</td>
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
