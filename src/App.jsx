// filepath: src/App.jsx
import React, { useState, useCallback, useMemo } from 'react';
import { useGetPostsQuery, useAddPostMutation, useDeletePostMutation } from './services/api';
import BlogCard from './components/BlogCard';
import BlogForm from './components/BlogForm';

const App = () => {
  const [page, setPage] = useState(1);
  const limit = 10;

  // RTK Query hooks
  const { 
    data, 
    error, 
    isLoading, 
    isFetching,
    refetch 
  } = useGetPostsQuery(
    { page, limit },
    {
      // Only refetch if data is stale
      refetchOnFocus: false,
      refetchOnReconnect: true,
    }
  );

  const [addPost, { isLoading: isSubmitting }] = useAddPostMutation();
  const [deletePost] = useDeletePostMutation();

  // Process posts: deduplicate, sort by createdAt desc, limit to 10
  const processedPosts = useMemo(() => {
    if (!data?.data) return [];

    // 1. Deduplicate by ID (keep first occurrence)
    const seenIds = new Set();
    const unique = data.data.filter((post) => {
      if (seenIds.has(post.id)) return false;
      seenIds.add(post.id);
      return true;
    });

    // 2. Sort: posts with createdAt first (newest first), then API posts by ID desc
    const sorted = [...unique].sort((a, b) => {
      // Both have createdAt → sort by date descending
      if (a.createdAt && b.createdAt) {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      // Only a has createdAt → a comes first (user-created posts on top)
      if (a.createdAt && !b.createdAt) return -1;
      // Only b has createdAt → b comes first
      if (!a.createdAt && b.createdAt) return 1;
      // Neither has createdAt → sort by ID descending (most recent API posts first)
      return b.id - a.id;
    });

    // 3. Enforce 10-post display limit
    return sorted.slice(0, 10);
  }, [data]);

  // Handle form submission
  const handleSubmit = useCallback(async (postData) => {
    // addPost returns a promise — we await it so BlogForm can clear on success
    const result = await addPost(postData).unwrap();
    return result;
  }, [addPost]);

  // Handle delete
  const handleDelete = useCallback(async (id) => {
    try {
      await deletePost(id).unwrap();
    } catch (err) {
      console.error('Failed to delete post:', err);
    }
  }, [deletePost]);

  // Pagination handlers
  const handleNextPage = () => setPage(prev => prev + 1);
  const handlePrevPage = () => setPage(prev => Math.max(1, prev - 1));

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.title}>Blog Posts</h1>
        <p style={styles.subtitle}>Create and manage your blog posts</p>
      </header>

      <main style={styles.main}>
        {/* Blog Form */}
        <BlogForm 
          onSubmit={handleSubmit} 
          isSubmitting={isSubmitting}
        />

        {/* Error State */}
        {error && (
          <div style={styles.errorContainer}>
            <p style={styles.errorText}>
              Error: {error.status ? `HTTP error! status: ${error.status}` : error.message}
            </p>
            <button onClick={refetch} style={styles.retryButton}>
              Retry
            </button>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div style={styles.loadingContainer}>
            <div style={styles.spinner}></div>
            <p>Loading posts...</p>
          </div>
        )}

        {/* Blog List */}
        {!isLoading && !error && processedPosts.length > 0 && (
          <>
            <div style={styles.listHeader}>
              <span style={styles.postCount}>
                Page {data?.page || page} • {processedPosts.length} posts
              </span>
              {isFetching && <span style={styles.refreshing}>Refreshing...</span>}
            </div>

            <div style={styles.cardList}>
              {processedPosts.map((post) => (
                <BlogCard
                  key={post.id}
                  post={post}
                  onDelete={handleDelete}
                />
              ))}
            </div>

            {/* Pagination */}
            <div style={styles.pagination}>
              <button
                onClick={handlePrevPage}
                disabled={page === 1}
                style={{
                  ...styles.pageButton,
                  ...(page === 1 ? styles.pageButtonDisabled : {}),
                }}
              >
                Previous
              </button>
              <span style={styles.pageNumber}>Page {page}</span>
              <button
                onClick={handleNextPage}
                disabled={processedPosts.length < limit}
                style={{
                  ...styles.pageButton,
                  ...(processedPosts.length < limit ? styles.pageButtonDisabled : {}),
                }}
              >
                Next
              </button>
            </div>
          </>
        )}

        {/* Empty State */}
        {!isLoading && !error && processedPosts.length === 0 && (
          <div style={styles.emptyContainer}>
            <p>No posts found. Create your first blog post above!</p>
          </div>
        )}
      </main>
    </div>
  );
};

const styles = {
  container: {
    maxWidth: '800px',
    margin: '0 auto',
    padding: '24px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  header: {
    textAlign: 'center',
    marginBottom: '32px',
  },
  title: {
    margin: '0 0 8px 0',
    fontSize: '32px',
    fontWeight: '700',
    color: '#1a1a1a',
  },
  subtitle: {
    margin: 0,
    fontSize: '16px',
    color: '#6b7280',
  },
  main: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '48px',
    color: '#6b7280',
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '3px solid #e5e7eb',
    borderTopColor: '#3b82f6',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
    marginBottom: '16px',
  },
  errorContainer: {
    backgroundColor: '#fee2e2',
    border: '1px solid #fecaca',
    borderRadius: '8px',
    padding: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  errorText: {
    margin: 0,
    color: '#dc2626',
    fontSize: '14px',
  },
  retryButton: {
    backgroundColor: '#dc2626',
    color: '#fff',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
  },
  listHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px',
  },
  postCount: {
    fontSize: '14px',
    color: '#6b7280',
    fontWeight: '500',
  },
  refreshing: {
    fontSize: '12px',
    color: '#3b82f6',
  },
  cardList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  pagination: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '16px',
    marginTop: '16px',
  },
  pageButton: {
    backgroundColor: '#3b82f6',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
    transition: 'background-color 0.2s ease',
  },
  pageButtonDisabled: {
    backgroundColor: '#d1d5db',
    cursor: 'not-allowed',
  },
  pageNumber: {
    fontSize: '14px',
    color: '#374151',
    fontWeight: '500',
  },
  emptyContainer: {
    textAlign: 'center',
    padding: '48px',
    color: '#6b7280',
    backgroundColor: '#f9fafb',
    borderRadius: '12px',
  },
};

// Add keyframe animation for spinner
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`;
document.head.appendChild(styleSheet);

export default App;