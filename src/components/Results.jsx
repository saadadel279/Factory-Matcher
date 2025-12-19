/**
 * Results Component
 * 
 * Displays the top 3 matching factories with scores and details.
 * Shows score breakdown and match quality.
 */

import { getMatchQuality, getMatchQualityColor } from '../services/scoringService';

export default function Results({ matches, requirements, onNewSearch }) {
    if (!matches || matches.length === 0) {
        return (
            <div className="results-empty">
                <div className="empty-icon">🔍</div>
                <h3>No Matches Found</h3>
                <p>Try adjusting your requirements</p>
                <button onClick={onNewSearch} className="btn btn-primary">
                    New Search
                </button>
            </div>
        );
    }

    return (
        <div className="results">
            <div className="results-header">
                <h2>🎯 Top 3 Matching Factories</h2>
                <p>Based on your requirements</p>
            </div>

            {requirements && (
                <div className="requirements-summary">
                    <h3>Your Requirements:</h3>
                    <div className="requirement-tags">
                        <span className="tag">
                            <strong>Industry:</strong> {requirements.industry}
                        </span>
                        <span className="tag">
                            <strong>City:</strong> {requirements.city}
                        </span>
                        <span className="tag">
                            <strong>Capacity:</strong> {requirements.capacity}+
                        </span>
                        <span className="tag">
                            <strong>Budget:</strong> {requirements.budgetLevel}
                        </span>
                    </div>
                </div>
            )}

            <div className="matches-container">
                {matches.map((factory, index) => (
                    <div key={factory.id} className="factory-card">
                        <div className="card-header">
                            <div className="rank-badge">#{index + 1}</div>
                            <div className="factory-info">
                                <h3>{factory.name}</h3>
                                <div className="factory-badges">
                                    <span className="badge badge-industry">{factory.industry}</span>
                                    <span className="badge badge-city">{factory.city}</span>
                                </div>
                            </div>
                        </div>

                        <div className="match-score-section">
                            <div className="score-circle" style={{ borderColor: getMatchQualityColor(factory.matchScore) }}>
                                <div className="score-value">{factory.matchScore}</div>
                                <div className="score-max">/100</div>
                            </div>
                            <div className="score-quality" style={{ color: getMatchQualityColor(factory.matchScore) }}>
                                {getMatchQuality(factory.matchScore)}
                            </div>
                        </div>

                        <div className="factory-details">
                            <div className="detail-row">
                                <span className="detail-label">📊 Capacity:</span>
                                <span className="detail-value">{factory.capacity} units</span>
                            </div>
                            <div className="detail-row">
                                <span className="detail-label">💰 Price Level:</span>
                                <span className="detail-value">{factory.priceLevel}</span>
                            </div>
                            <div className="detail-row">
                                <span className="detail-label">⭐ Rating:</span>
                                <span className="detail-value">
                                    {factory.rating > 0 ? `${factory.rating}/5` : 'Not rated'}
                                </span>
                            </div>
                        </div>

                        {factory.scoreBreakdown && factory.scoreBreakdown.length > 0 && (
                            <div className="score-breakdown">
                                <h4>Why This Match?</h4>
                                <div className="breakdown-items">
                                    {factory.scoreBreakdown.map((item, idx) => (
                                        <div key={idx} className="breakdown-item">
                                            <span className="breakdown-rule">{item.rule}</span>
                                            <span className="breakdown-points">+{item.points}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            <div className="results-actions">
                <button onClick={onNewSearch} className="btn btn-secondary">
                    🔄 Start New Search
                </button>
            </div>
        </div>
    );
}
