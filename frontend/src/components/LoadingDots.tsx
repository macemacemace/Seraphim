type LoadingDotsProps = {
  message?: string;
};

export default function LoadingDots({ message }: LoadingDotsProps) {
  return (
    <div className="feed-loading" role="status">
      <span className="visually-hidden">Loading</span>
      <div className="dots" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
      {message && <p className="feed-message">{message}</p>}
    </div>
  );
}
