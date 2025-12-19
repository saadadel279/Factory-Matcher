/**
 * User Form Component
 * 
 * Collects user requirements for factory matching:
 * - Industry
 * - City
 * - Required capacity
 * - Budget level
 */

import { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { addUser, addResult, addToSyncQueue } from '../db/indexedDb';
import {
    findTopMatches,
    validateRequirements,
    getAvailableIndustries,
    getAvailableCities
} from '../services/scoringService';

export default function UserForm({ onMatchComplete }) {
    const [formData, setFormData] = useState({
        industry: '',
        city: '',
        capacity: '',
        budgetLevel: 'medium'
    });

    const [industries, setIndustries] = useState([]);
    const [cities, setCities] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Load available industries and cities on mount
    useEffect(() => {
        loadOptions();
    }, []);

    const loadOptions = async () => {
        try {
            const [availableIndustries, availableCities] = await Promise.all([
                getAvailableIndustries(),
                getAvailableCities()
            ]);

            setIndustries(availableIndustries);
            setCities(availableCities);
        } catch (err) {
            console.error('Error loading options:', err);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        setError(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        // Prepare requirements
        const requirements = {
            industry: formData.industry,
            city: formData.city,
            capacity: parseInt(formData.capacity),
            budgetLevel: formData.budgetLevel
        };

        // Validate
        const validation = validateRequirements(requirements);
        if (!validation.valid) {
            setError(validation.errors.join(', '));
            return;
        }

        setLoading(true);

        try {
            // Create user record
            const userId = uuidv4();
            const now = Date.now();

            const userRecord = {
                id: userId,
                ...requirements,
                synced: false,
                createdAt: now,
                updatedAt: now
            };

            // Save user to IndexedDB
            await addUser(userRecord);

            // Add to sync queue
            await addToSyncQueue({
                id: uuidv4(),
                collection: 'users',
                documentId: userId,
                data: userRecord,
                operation: 'create',
                createdAt: now
            });

            // Find matching factories
            const matches = await findTopMatches(requirements);

            // Save results
            const resultId = uuidv4();
            const resultRecord = {
                id: resultId,
                userId: userId,
                requirements,
                matches,
                synced: false,
                createdAt: now,
                updatedAt: now
            };

            await addResult(resultRecord);

            // Add to sync queue
            await addToSyncQueue({
                id: uuidv4(),
                collection: 'results',
                documentId: resultId,
                data: resultRecord,
                operation: 'create',
                createdAt: now
            });

            // Notify parent component
            if (onMatchComplete) {
                onMatchComplete({
                    userId,
                    resultId,
                    matches,
                    requirements
                });
            }

        } catch (err) {
            console.error('Error processing form:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="user-form">
            <div className="form-header">
                <h2>🔍 Find Your Perfect Factory</h2>
                <p>Tell us what you need, and we'll match you with the best factories</p>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label htmlFor="industry">
                        <span className="label-icon">🏭</span>
                        Industry *
                    </label>
                    <select
                        id="industry"
                        name="industry"
                        value={formData.industry}
                        onChange={handleChange}
                        required
                        disabled={loading}
                    >
                        <option value="">Select an industry</option>
                        {industries.map(industry => (
                            <option key={industry} value={industry}>
                                {industry}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="form-group">
                    <label htmlFor="city">
                        <span className="label-icon">📍</span>
                        City *
                    </label>
                    <select
                        id="city"
                        name="city"
                        value={formData.city}
                        onChange={handleChange}
                        required
                        disabled={loading}
                    >
                        <option value="">Select a city</option>
                        {cities.map(city => (
                            <option key={city} value={city}>
                                {city}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="form-group">
                    <label htmlFor="capacity">
                        <span className="label-icon">📊</span>
                        Required Production Capacity *
                    </label>
                    <input
                        type="number"
                        id="capacity"
                        name="capacity"
                        value={formData.capacity}
                        onChange={handleChange}
                        placeholder="e.g., 500"
                        min="1"
                        required
                        disabled={loading}
                    />
                    <small>Minimum production capacity needed</small>
                </div>

                <div className="form-group">
                    <label>
                        <span className="label-icon">💰</span>
                        Budget Level *
                    </label>
                    <div className="radio-group">
                        <label className="radio-label">
                            <input
                                type="radio"
                                name="budgetLevel"
                                value="low"
                                checked={formData.budgetLevel === 'low'}
                                onChange={handleChange}
                                disabled={loading}
                            />
                            <span className="radio-text">
                                <strong>Low</strong>
                                <small>Budget-friendly options</small>
                            </span>
                        </label>

                        <label className="radio-label">
                            <input
                                type="radio"
                                name="budgetLevel"
                                value="medium"
                                checked={formData.budgetLevel === 'medium'}
                                onChange={handleChange}
                                disabled={loading}
                            />
                            <span className="radio-text">
                                <strong>Medium</strong>
                                <small>Balanced cost and quality</small>
                            </span>
                        </label>

                        <label className="radio-label">
                            <input
                                type="radio"
                                name="budgetLevel"
                                value="high"
                                checked={formData.budgetLevel === 'high'}
                                onChange={handleChange}
                                disabled={loading}
                            />
                            <span className="radio-text">
                                <strong>High</strong>
                                <small>Premium quality</small>
                            </span>
                        </label>
                    </div>
                </div>

                {error && (
                    <div className="error-message">
                        <span className="error-icon">⚠️</span>
                        <span>{error}</span>
                    </div>
                )}

                <button
                    type="submit"
                    className="btn btn-primary btn-large"
                    disabled={loading}
                >
                    {loading ? '⏳ Finding Matches...' : '🎯 Find Matching Factories'}
                </button>
            </form>
        </div>
    );
}
