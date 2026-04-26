// filepath: src/components/BlogForm.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAutosaveDraftMutation } from '../services/api';

const BlogForm = ({ onSubmit, isSubmitting }) => {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [lastSaved, setLastSaved] = useState(null);
  const [isDirty, setIsDirty] = useState(false);
  
  // Refs for tracking
  const titleRef = useRef(title);
  const bodyRef = useRef(body);
  const isSubmittingRef = useRef(false);
  const autosaveTimerRef = useRef(null);
  
  // RTK Query mutation for autosave
  const [autosaveDraft, { isLoading: isAutosaving }] = useAutosaveDraftMutation();

  // Update refs when state changes
  useEffect(() => {
    titleRef.current = title;
    bodyRef.current = body;
  }, [title, body]);

  // Track if form is dirty
  useEffect(() => {
    if (title || body) {
      setIsDirty(true);
    }
  }, [title, body]);

  // Debounced autosave function
  const performAutosave = useCallback(() => {
    const currentTitle = titleRef.current;
    const currentBody = bodyRef.current;
    
    // Don't autosave if empty or if currently submitting
    if (!currentTitle.trim() || !currentBody.trim() || isSubmittingRef.current) {
      return;
    }

    // Perform autosave
    autosaveDraft({
      title: currentTitle,
      body: currentBody,
      savedAt: new Date().toISOString(),
    })
      .unwrap()
      .then(() => {
        setLastSaved(new Date());
      })
      .catch((error) => {
        console.error('Autosave failed:', error);
      });
  }, [autosaveDraft]);

  // Set up autosave interval (every 3 seconds when form is dirty)
  useEffect(() => {
    if (isDirty && !isSubmitting) {
      // Clear any existing timer
      if (autosaveTimerRef.current) {
        clearInterval(autosaveTimerRef.current);
      }

      // Set up new interval
      autosaveTimerRef.current = setInterval(() => {
        if (isDirty) {
          performAutosave();
        }
      }, 3000);

      // Cleanup on unmount or when dirty changes
      return () => {
        if (autosaveTimerRef.current) {
          clearInterval(autosaveTimerRef.current);
        }
      };
    }
  }, [isDirty, isSubmitting, performAutosave]);

  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Prevent duplicate submissions
    if (isSubmitting || !title.trim() || !body.trim()) {
      return;
    }

    isSubmittingRef.current = true;
    
    onSubmit({ title: title.trim(), body: body.trim() });
  };

  // Handle input changes
  const handleTitleChange = (e) => {
    setTitle(e.target.value);
  };

  const handleBodyChange = (e) => {
    setBody(e.target.value);
  };

  // Format last saved time
  const formatLastSaved = () => {
    if (!lastSaved) return '';
    const now = new Date();
    const diff = Math.floor((now - lastSaved) / 1000);
    
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return lastSaved.toLocaleTimeString();
  };

  return (
    <div className="blog-form-container" style={styles.container}>
      <h2 style={styles.heading}>Create New Blog Post</h2>
      
      <form onSubmit={handleSubmit} style={styles.form}>
        <div style={styles.formGroup}>
          <label htmlFor="title" style={styles.label}>Title</label>
          <input
            type="text"
            id="title"
            value={title}
            onChange={handleTitleChange}
            placeholder="Enter blog title..."
            style={styles.input}
            disabled={isSubmitting}
            required
          />
        </div>

        <div style={styles.formGroup}>
          <label htmlFor="body" style={styles.label}>Content</label>
          <textarea
            id="body"
            value={body}
            onChange={handleBodyChange}
            placeholder="Write your blog content here..."
            style={styles.textarea}
            rows={5}
            disabled={isSubmitting}
            required
          />
        </div>

        <div style={styles.formFooter}>
          <div style={styles.autosaveInfo}>
            {isAutosaving && <span style={styles.saving}>Saving...</span>}
            {!isAutosaving && lastSaved && (
              <span style={styles.saved}>Draft saved {formatLastSaved()}</span>
            )}
            {isDirty && !lastSaved && !isAutosaving && (
              <span style={styles.unsaved}>Typing...</span>
            )}
          </div>

          <button
            type="submit"
            style={{
              ...styles.submitButton,
              ...(isSubmitting ? styles.submitButtonDisabled : {}),
            }}
            disabled={isSubmitting || !title.trim() || !body.trim()}
          >
            {isSubmitting ? (
              <>
                <span style={styles.spinner}></span>
                Creating...
              </>
            ) : (
              'Create Blog'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

const styles = {
  container: {
    backgroundColor: '#fff',
    borderRadius: '12px',
    padding: '24px',
    marginBottom: '24px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
    border: '1px solid #e0e0e0',
  },
  heading: {
    margin: '0 0 20px 0',
    fontSize: '20px',
    fontWeight: '600',
    color: '#1a1a1a',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  label: {
    fontSize: '14px',
    fontWeight: '500',
    color: '#374151',
  },
  input: {
    padding: '12px',
    fontSize: '14px',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    outline: 'none',
    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
    fontFamily: 'inherit',
  },
  textarea: {
    padding: '12px',
    fontSize: '14px',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    outline: 'none',
    resize: 'vertical',
    minHeight: '100px',
    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
    fontFamily: 'inherit',
    lineHeight: '1.5',
  },
  formFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '8px',
  },
  autosaveInfo: {
    fontSize: '12px',
    color: '#6b7280',
  },
  saving: {
    color: '#f59e0b',
  },
  saved: {
    color: '#10b981',
  },
  unsaved: {
    color: '#6b7280',
  },
  submitButton: {
    backgroundColor: '#3b82f6',
    color: '#fff',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'background-color 0.2s ease, transform 0.1s ease',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  submitButtonDisabled: {
    backgroundColor: '#9ca3af',
    cursor: 'not-allowed',
  },
  spinner: {
    width: '14px',
    height: '14px',
    border: '2px solid #fff',
    borderTopColor: 'transparent',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
};

export default BlogForm;