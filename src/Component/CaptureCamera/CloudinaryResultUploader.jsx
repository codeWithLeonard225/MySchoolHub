
import React, { useState } from "react";
import { toast } from "react-toastify";
import imageCompression from "browser-image-compression";

const CLOUD_NAME = "dyt1xzrcv";
const UPLOAD_PRESET = "firstTime";

const MAX_FILE_SIZE_MB = 5;

const ALLOWED_TYPES = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/gif",
    "image/webp",
];

const CloudinaryResultUploader = ({
    onUploadSuccess,
    onUploadStart,
    onUploadProgress,
    onUploadComplete,
    folder = "SchoolApp/NationalResults",
}) => {
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState(null);

    const validateFile = (selectedFile) => {
        if (!selectedFile) return false;

        if (!ALLOWED_TYPES.includes(selectedFile.type)) {
            toast.error("Invalid image type. Please select JPG, PNG, GIF or WebP.");
            return false;
        }

        if (selectedFile.size / 1024 / 1024 > MAX_FILE_SIZE_MB) {
            toast.error(`File too large. Maximum size is ${MAX_FILE_SIZE_MB}MB.`);
            return false;
        }

        return true;
    };

    const compressImage = async (selectedFile) => {
        try {
            return await imageCompression(selectedFile, {
                maxSizeMB: 1,
                maxWidthOrHeight: 1024,
                useWebWorker: true,
                fileType: selectedFile.type || "image/jpeg",
            });
        } catch (err) {
            console.error("Image compression failed:", err);
            return selectedFile;
        }
    };

    const uploadFile = async (selectedFile) => {
        setUploading(true);
        setProgress(0);
        setError(null);

        onUploadStart?.();

        try {
            const formData = new FormData();
            formData.append("file", selectedFile);
            formData.append("upload_preset", UPLOAD_PRESET);
            formData.append("folder", folder);

            const xhr = new XMLHttpRequest();

            xhr.upload.addEventListener("progress", (event) => {
                if (event.lengthComputable) {
                    const percent = Math.round(
                        (event.loaded / event.total) * 100
                    );

                    setProgress(percent);
                    onUploadProgress?.(percent);
                }
            });

            xhr.onload = () => {
                setUploading(false);

                if (xhr.status >= 200 && xhr.status < 300) {
                    try {
                        const data = JSON.parse(xhr.responseText);

                        if (!data.secure_url) {
                            throw new Error("Cloudinary did not return an image URL.");
                        }

                        setProgress(100);
                        onUploadProgress?.(100);

                        onUploadSuccess?.(
                            data.secure_url,
                            data.public_id
                        );

                        setFile(null);
                        toast.success("National result photo uploaded successfully!");
                    } catch (err) {
                        console.error("Upload response error:", err);
                        setError("Invalid response from Cloudinary.");
                        toast.error("Image upload failed.");
                    }
                } else {
                    let message = "Image upload failed.";

                    try {
                        const data = JSON.parse(xhr.responseText);
                        message = data?.error?.message || message;
                    } catch {}

                    setError(message);
                    toast.error(message);
                }

                onUploadComplete?.();
            };

            xhr.onerror = () => {
                setUploading(false);
                setError("Network error. Please check your internet connection.");
                toast.error("Network error while uploading image.");
                onUploadComplete?.();
            };

            xhr.onabort = () => {
                setUploading(false);
                setError("Image upload was cancelled.");
                onUploadComplete?.();
            };

            xhr.open(
                "POST",
                `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`
            );

            xhr.send(formData);
        } catch (err) {
            console.error("Upload error:", err);
            setUploading(false);
            setError("Upload failed. Please try again.");
            toast.error("Upload failed. Please try again.");
            onUploadComplete?.();
        }
    };

    const handleFileChange = async (event) => {
        const selectedFile = event.target.files?.[0];

        if (!selectedFile) return;

        if (!validateFile(selectedFile)) {
            event.target.value = "";
            return;
        }

        try {
            setFile(selectedFile);
            setError(null);

            const compressedFile = await compressImage(selectedFile);
            await uploadFile(compressedFile);
        } catch (err) {
            console.error("File processing failed:", err);
            setFile(null);
            toast.error("Unable to process selected image.");
        }

        event.target.value = "";
    };

    return (
        <div className="border border-dashed border-gray-300 rounded-md p-4 text-center">
            <label
                htmlFor="national-result-image-upload-input"
                className={`cursor-pointer font-medium ${
                    uploading
                        ? "text-gray-400 cursor-not-allowed"
                        : "text-indigo-600 hover:text-indigo-800"
                }`}
            >
                {uploading
                    ? `Uploading ${file?.name || "photo"}...`
                    : "Click to upload National Result photo"}

                <input
                    id="national-result-image-upload-input"
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    onChange={handleFileChange}
                    disabled={uploading}
                    className="hidden"
                />
            </label>

            {uploading && (
                <div className="w-full mt-3">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                            className="bg-indigo-500 h-2 rounded-full transition-all duration-200"
                            style={{ width: `${progress}%` }}
                        />
                    </div>

                    <p className="text-xs text-gray-600 mt-1">
                        {progress}% uploaded
                    </p>
                </div>
            )}

            {error && (
                <p className="text-red-500 text-sm mt-2">{error}</p>
            )}

            {!uploading && file && !error && (
                <p className="text-green-600 text-sm mt-2">
                    Image uploaded successfully.
                </p>
            )}
        </div>
    );
};

export default CloudinaryResultUploader;
