/**
 * Frontend utility to sort colleges in descending order of cutoff percentile.
 * 
 * @param {Array} colleges - Array of college objects
 * @returns {Array} - Sorted array
 */
export const sortColleges = (colleges) => {
    if (!colleges || !Array.isArray(colleges)) return [];

    return [...colleges].sort((a, b) => {
        const valA = parseFloat(a.cutoff_percentile || a.percentile || a.cutoff || 0);
        const valB = parseFloat(b.cutoff_percentile || b.percentile || b.cutoff || 0);
        return valB - valA;
    });
};
