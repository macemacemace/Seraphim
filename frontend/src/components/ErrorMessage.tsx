import AlertIcon from "../icons/AlertIcon";

type ErrorMessageProps = {
  message: string;
};

export default function ErrorMessage({ message }: ErrorMessageProps) {
  return (
    <p className="error-message" role="alert">
      <AlertIcon /> {message}
    </p>
  );
}
