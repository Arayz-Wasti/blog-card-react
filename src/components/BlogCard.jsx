// filepath: src/components/BlogCard.jsx
import React from 'react';

const BlogCard = ({ post, onDelete, isOptimistic = false }) => {
  const { id, title, body } = post;

  return (
    <div className="blog-card" style={styles.card}>
      <div style={styles.cardHeader}>
        <span style={styles.cardId}>#{id}</span>
        {isOptimistic && <span style={styles.optimisticBadge}>Creating...</span>}
      </div>
      
      <h3 style={styles.title}>{title}</h3>
      <p style={styles.body}>{body}</p>
      
      <div style={styles.cardFooter}>
        <button 
          onClick={() => onDelete(id)}
          style={styles.deleteButton}
        >
          Delete
        </button>
      </div>
    </div>
  );
};

const styles = {
  card: {
    backgroundColor: '#fff',
    borderRadius: '12px',
    padding: '20px',
    marginBottom: '16px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
    border: '1px solid #e0e0e0',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
  },
  cardId: {
    fontSize: '12px',
    color: '#888',
    fontWeight: '500',
  },
  optimisticBadge: {
    fontSize: '11px',
    color: '#f59e0b',
    backgroundColor: '#fef3c7',
    padding: '4px 8px',
    borderRadius: '4px',
    fontWeight: '500',
  },
  title: {
    margin: '0 0 12px 0',
    fontSize: '18px',
    fontWeight: '600',
    color: '#1a1a1a',
    textTransform: 'capitalize',
  },
  body: {
    margin: '0 0 16px 0',
    fontSize: '14px',
    color: '#555',
    lineHeight: '1.6',
  },
  cardFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
  },
  deleteButton: {
    backgroundColor: '#fee2e2',
    color: '#dc2626',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '500',
    transition: 'background-color 0.2s ease',
  },
};

export default BlogCard;