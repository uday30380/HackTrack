function StateMessage({ type = 'empty', title, message, actionLabel, onAction }) {
  return (
    <div className={`state-box state-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      {type === 'loading' && <div className="spinner" aria-hidden="true" />}
      {title && <h3 className="state-title">{title}</h3>}
      {message && <p className="state-message">{message}</p>}
      {actionLabel && onAction && (
        <button type="button" className="btn btn-secondary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default StateMessage;
