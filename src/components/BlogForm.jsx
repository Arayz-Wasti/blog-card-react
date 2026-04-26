// filepath: src/components/BlogForm.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';

const DRAFT_STORAGE_KEY = 'blog-draft';
const AUTOSAVE_DEBOUNCE_MS = 1500; // 1.5 seconds after user stops typing

const BlogForm = ({ onSubmit, isSubmitting }) => {
  // Load initial state from localStorage draft (if exists)
  const loadDraft = () => {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const draft = JSON.parse(saved);
        return { title: draft.title || '', body: draft.body || '' };
      }
    } catch {
      // Ignore corrupted localStorage data
    }
    return { title: '', body: '' };
  };

  const initialDraft = loadDraft();
  const [title, setTitle] = useState(initialDraft.title);
  const [body, setBody] = useState(initialDraft.body);
  const [lastSaved, setLastSaved] = useState(null);
  const [isDirty, setIsDirty] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Ref for debounce timer
  const debounceTimerRef = useRef(null);
  const isSubmittingRef = useRef(false);

  // Keep submitting ref in sync
  useEffect(() => {
    isSubmittingRef.current = isSubmitting;
  }, [isSubmitting]);

  // Debounced autosave to localStorage
  // This is called on every keystroke but only executes after AUTOSAVE_DEBOUNCE_MS of inactivity
  const debouncedSave = useCallback((currentTitle, currentBody) => {
    // Clear any pending save
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Don't save if empty
    if (!currentTitle.trim() && !currentBody.trim()) {
      return;
    }

    // Set new debounced save
    debounceTimerRef.current = setTimeout(() => {
      if (isSubmittingRef.current) return;

      try {
        localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({
            title: currentTitle,
            body: currentBody,
            savedAt: new Date().toISOString(),
          })
        );
        setLastSaved(new Date());
        setIsTyping(false);
      } catch (error) {
        console.error('Failed to save draft to localStorage:', error);
      }
    }, AUTOSAVE_DEBOUNCE_MS);
  }, []);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Handle input changes — trigger debounced save
  const handleTitleChange = (e) => {
    const newTitle = e.target.value;
    setTitle(newTitle);
    setIsDirty(true);
    setIsTyping(true);
    debouncedSave(newTitle, body);
  };

  const handleBodyChange = (e) => {
    const newBody = e.target.value;
    setBody(newBody);
    setIsDirty(true);
    setIsTyping(true);
    debouncedSave(title, newBody);
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Prevent duplicate submissions
    if (isSubmitting || !title.trim() || !body.trim()) {
      return;
    }

    // Cancel any pending autosave
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    try {
      await onSubmit({ title: title.trim(), body: body.trim() });

      // Clear form on success
      setTitle('');
      setBody('');
      setIsDirty(false);
      setLastSaved(null);

      // Clear draft from localStorage
      localStorage.removeItem(DRAFT_STORAGE_KEY);

      // Show success feedback
      setSubmitSuccess(true);
      setTimeout(() => setSubmitSuccess(false), 3000);
    } catch (err) {
      console.error('Submit failed:', err);
    }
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

      {submitSuccess && (
        <div style={styles.successMessage}>
          ✅ Blog post created successfully!
        </div>
      )}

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
            {isTyping && (
              <span style={styles.unsaved}>Typing...</span>
            )}
            {!isTyping && lastSaved && (
              <span style={styles.saved}>Draft saved {formatLastSaved()}</span>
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
  successMessage: {
    backgroundColor: '#d1fae5',
    color: '#065f46',
    padding: '12px 16px',
    borderRadius: '8px',
    marginBottom: '16px',
    fontSize: '14px',
    fontWeight: '500',
    border: '1px solid #a7f3d0',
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