/**
 * Factory Scoring Service
 * 
 * Implements a rules-based scoring algorithm to match user requirements
 * with the most suitable factories.
 * 
 * Scoring Rules:
 * - Same industry: +40 points
 * - Same city: +20 points
 * - Factory capacity >= required capacity: +25 points
 * - Same budget level: +15 points
 * 
 * Maximum possible score: 100 points
 */

import { getAllFactories } from '../db/indexedDb.js';

/**
 * Calculate match score for a single factory based on user requirements
 * @param {Object} factory - Factory object
 * @param {Object} requirements - User requirements
 * @returns {Object} Score details with total and breakdown
 */
export function calculateFactoryScore(factory, requirements) {
    let score = 0;
    const breakdown = [];

    // Rule 1: Same industry (+40 points)
    if (factory.industry.toLowerCase() === requirements.industry.toLowerCase()) {
        score += 40;
        breakdown.push({ rule: 'Industry Match', points: 40 });
    }

    // Rule 2: Same city (+20 points)
    if (factory.city.toLowerCase() === requirements.city.toLowerCase()) {
        score += 20;
        breakdown.push({ rule: 'City Match', points: 20 });
    }

    // Rule 3: Capacity match (+25 points)
    if (factory.capacity >= requirements.capacity) {
        score += 25;
        breakdown.push({ rule: 'Capacity Match', points: 25 });
    }

    // Rule 4: Budget level match (+15 points)
    if (factory.priceLevel.toLowerCase() === requirements.budgetLevel.toLowerCase()) {
        score += 15;
        breakdown.push({ rule: 'Budget Match', points: 15 });
    }

    return {
        score,
        breakdown
    };
}

/**
 * Find the top 3 matching factories for user requirements
 * @param {Object} requirements - User requirements object
 * @returns {Promise<Array>} Top 3 factories with scores
 */
export async function findTopMatches(requirements) {
    try {
        // Load all factories from IndexedDB
        const allFactories = await getAllFactories();

        if (allFactories.length === 0) {
            throw new Error('No factories found in database. Please import factory data first.');
        }

        // Calculate score for each factory
        const scoredFactories = allFactories.map(factory => {
            const scoreData = calculateFactoryScore(factory, requirements);
            return {
                ...factory,
                matchScore: scoreData.score,
                scoreBreakdown: scoreData.breakdown
            };
        });

        // Sort by score (descending)
        scoredFactories.sort((a, b) => b.matchScore - a.matchScore);

        // Return top 3
        const topMatches = scoredFactories.slice(0, 3);

        return topMatches;

    } catch (error) {
        console.error('Error finding matches:', error);
        throw error;
    }
}

/**
 * Get match quality description based on score
 * @param {number} score - Match score (0-100)
 * @returns {string} Quality description
 */
export function getMatchQuality(score) {
    if (score >= 90) return 'Excellent Match';
    if (score >= 70) return 'Great Match';
    if (score >= 50) return 'Good Match';
    if (score >= 30) return 'Fair Match';
    return 'Partial Match';
}

/**
 * Get match quality color for UI display
 * @param {number} score - Match score (0-100)
 * @returns {string} Color code
 */
export function getMatchQualityColor(score) {
    if (score >= 90) return '#10b981'; // Green
    if (score >= 70) return '#3b82f6'; // Blue
    if (score >= 50) return '#f59e0b'; // Orange
    if (score >= 30) return '#ef4444'; // Red
    return '#6b7280'; // Gray
}

/**
 * Validate user requirements
 * @param {Object} requirements - User requirements to validate
 * @returns {Object} Validation result
 */
export function validateRequirements(requirements) {
    const errors = [];

    if (!requirements.industry || requirements.industry.trim() === '') {
        errors.push('Industry is required');
    }

    if (!requirements.city || requirements.city.trim() === '') {
        errors.push('City is required');
    }

    if (!requirements.capacity || requirements.capacity <= 0) {
        errors.push('Capacity must be greater than 0');
    }

    if (!requirements.budgetLevel || !['low', 'medium', 'high'].includes(requirements.budgetLevel.toLowerCase())) {
        errors.push('Budget level must be low, medium, or high');
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

/**
 * Get statistics about matching results
 * @param {Array} matches - Array of matched factories
 * @returns {Object} Statistics
 */
export function getMatchStatistics(matches) {
    if (matches.length === 0) {
        return {
            averageScore: 0,
            highestScore: 0,
            lowestScore: 0,
            totalMatches: 0
        };
    }

    const scores = matches.map(m => m.matchScore);
    const sum = scores.reduce((acc, score) => acc + score, 0);

    return {
        averageScore: Math.round(sum / scores.length),
        highestScore: Math.max(...scores),
        lowestScore: Math.min(...scores),
        totalMatches: matches.length
    };
}

/**
 * Get available industries from all factories
 * @returns {Promise<Array>} Unique list of industries
 */
export async function getAvailableIndustries() {
    const factories = await getAllFactories();
    const industries = [...new Set(factories.map(f => f.industry))];
    return industries.sort();
}

/**
 * Get available cities from all factories
 * @returns {Promise<Array>} Unique list of cities
 */
export async function getAvailableCities() {
    const factories = await getAllFactories();
    const cities = [...new Set(factories.map(f => f.city))];
    return cities.sort();
}
