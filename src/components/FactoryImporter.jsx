/**
 * Factory Importer Component
 * 
 * Allows users to upload exactly 3 Excel files containing factory data.
 * Displays upload progress and imported factory information.
 */

import { useState } from 'react';
import { importFactoriesFromExcel, exportSampleToExcel } from '../services/excelService';

export default function FactoryImporter({ onImportComplete }) {
    const [selectedFiles, setSelectedFiles] = useState([]);
    const [importing, setImporting] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);

    const handleFileSelect = (e) => {
        const files = Array.from(e.target.files);
        setSelectedFiles(files);
        setError(null);
        setResult(null);
    };

    const handleImport = async () => {
        if (selectedFiles.length !== 3) {
            setError('Please select exactly 3 Excel files');
            return;
        }

        setImporting(true);
        setError(null);
        setResult(null);

        try {
            const importResult = await importFactoriesFromExcel(selectedFiles);

            if (importResult.success) {
                setResult(importResult);
                setSelectedFiles([]);

                // Notify parent component
                if (onImportComplete) {
                    onImportComplete(importResult);
                }
            } else {
                setError(importResult.message);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setImporting(false);
        }
    };

    const handleDownloadSample = () => {
        exportSampleToExcel();
    };

    const handleReset = () => {
        setSelectedFiles([]);
        setResult(null);
        setError(null);
    };

    return (
        <div className="factory-importer">
            <div className="importer-header">
                <h2>📥 Import Factory Data</h2>
                <p>Upload exactly 3 Excel files containing factory information</p>
            </div>

            {!result && (
                <div className="upload-section">
                    <div className="file-input-wrapper">
                        <label htmlFor="excel-files" className="file-label">
                            <span className="file-icon">📁</span>
                            <span>Choose Excel Files</span>
                        </label>
                        <input
                            id="excel-files"
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            multiple
                            onChange={handleFileSelect}
                            disabled={importing}
                        />
                    </div>

                    {selectedFiles.length > 0 && (
                        <div className="selected-files">
                            <h3>Selected Files ({selectedFiles.length}/3):</h3>
                            <ul>
                                {selectedFiles.map((file, index) => (
                                    <li key={index}>
                                        <span className="file-name">{file.name}</span>
                                        <span className="file-size">
                                            ({(file.size / 1024).toFixed(2)} KB)
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="action-buttons">
                        <button
                            onClick={handleImport}
                            disabled={selectedFiles.length !== 3 || importing}
                            className="btn btn-primary"
                        >
                            {importing ? '⏳ Importing...' : '📤 Import Factories'}
                        </button>

                        <button
                            onClick={handleDownloadSample}
                            className="btn btn-secondary"
                            disabled={importing}
                        >
                            📥 Download Sample Excel
                        </button>
                    </div>

                    {error && (
                        <div className="error-message">
                            <span className="error-icon">⚠️</span>
                            <span>{error}</span>
                        </div>
                    )}
                </div>
            )}

            {result && (
                <div className="import-success">
                    <div className="success-header">
                        <span className="success-icon">✅</span>
                        <h3>Import Successful!</h3>
                    </div>

                    <div className="success-stats">
                        <div className="stat">
                            <span className="stat-value">{result.count}</span>
                            <span className="stat-label">Factories Imported</span>
                        </div>
                        <div className="stat">
                            <span className="stat-value">{selectedFiles.length}</span>
                            <span className="stat-label">Files Processed</span>
                        </div>
                    </div>

                    <div className="factory-list">
                        <h4>Imported Factories:</h4>
                        <div className="factory-grid">
                            {result.factories.slice(0, 10).map((factory) => (
                                <div key={factory.id} className="factory-card-mini">
                                    <div className="factory-name">{factory.name}</div>
                                    <div className="factory-details">
                                        <span className="badge">{factory.industry}</span>
                                        <span className="badge">{factory.city}</span>
                                    </div>
                                    <div className="factory-meta">
                                        <span>Capacity: {factory.capacity}</span>
                                        <span>Price: {factory.priceLevel}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                        {result.factories.length > 10 && (
                            <p className="more-info">
                                ...and {result.factories.length - 10} more factories
                            </p>
                        )}
                    </div>

                    <button onClick={handleReset} className="btn btn-secondary">
                        Import More Files
                    </button>
                </div>
            )}
        </div>
    );
}
