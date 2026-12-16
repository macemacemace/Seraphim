import React, { useState } from "react";
import { useNavigate } from "react-router";
import ErrorMessage from "../components/ErrorMessage";
import { authFetch } from "../authFetch";

export default function SellPage() {
  const [title, setTitle] = useState("");
  const [type, setType] = useState("ITEM");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);

  const navigate = useNavigate();

  function removePhoto(index: number) {
    setPhotos(photos.filter((_, i) => i !== index));
  }

  function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (photos.length > 5) {
      setError("you can add up to 5 photos");
      return;
    }
    if (photos.length === 0 && type === "ITEM") {
      setError("items need atleast one photo");
      return;
    }
    setSubmitting(true);

    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const res = await authFetch("/api/listings", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: type,
              title: title,
              description: description,
              price: Number(price),
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            }),
          });
          const data = await res.json();
          if (res.status === 401) {
            localStorage.removeItem("token");
            localStorage.removeItem("refreshToken");
            navigate("/login");
            return;
          }

          if (!res.ok) {
            setError(data.error);
            setSubmitting(false);
            return;
          }

          for (const photo of photos) {
            const formData = new FormData();
            formData.append("photo", photo);

            const photoRes = await authFetch(
              `/api/listings/${data.id}/photos`,
              {
                method: "POST",
                body: formData,
              },
            );
            if (!photoRes.ok) {
              const photoData = await photoRes.json();
              setError(photoData.error);
              setSubmitting(false);
              return;
            }
          }

          navigate("/");
        } catch {
          setError(
            "Couldn't post your listing. Check your connection and try again.",
          );
          setSubmitting(false);
        }
      },
      () => {
        setError("We need your location to post a listing");
        setSubmitting(false);
      },
    );
  }

  let itemClass = "type-option";

  if (type === "ITEM") {
    itemClass = "type-option selected";
  }

  let serviceClass = "type-option";

  if (type === "SERVICE") {
    serviceClass = "type-option selected";
  }

  let buttonText = "Submit listing";
  if (submitting) {
    buttonText = "Posting...";
  }

  return (
    <main className="auth-page">
      <form onSubmit={handleSubmit} className="auth-form">
        <h1>Sell something</h1>
        <label>
          Title
          <input
            placeholder="What are you selling?"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <div className="type-toggle" role="group" aria-label="Listing type">
          <button
            type="button"
            className={itemClass}
            aria-pressed={type === "ITEM"}
            onClick={() => setType("ITEM")}
          >
            Item
          </button>
          <button
            type="button"
            className={serviceClass}
            aria-pressed={type === "SERVICE"}
            onClick={() => setType("SERVICE")}
          >
            Service
          </button>
        </div>
        <label>
          Price (MKD)
          <input
            type="number"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
        <label>
          Description
          <textarea
            name="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          ></textarea>
        </label>
        <label className="photo-picker">
          <span>Add photos ({photos.length})</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(e) => {
              if (e.target.files) {
                const picked = Array.from(e.target.files);

                setPhotos([...photos, ...picked]);
              }
              e.target.value = "";
            }}
          />
        </label>

        {photos.length > 0 && (
          <ul className="photo-list">
            {photos.map((photo, index) => (
              <li key={index}>
                {photo.name}
                <button
                  type="button"
                  aria-label={`Remove ${photo.name}`}
                  onClick={() => removePhoto(index)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        {error && <ErrorMessage message={error} />}
        <button type="submit" disabled={submitting}>{buttonText}</button>
      </form>
    </main>
  );
}
