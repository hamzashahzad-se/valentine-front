import React, { useState, useEffect, useRef } from 'react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const CameraCapture = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [cameraError, setCameraError] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [captureCount, setCaptureCount] = useState(0);
  const [location, setLocation] = useState(null);

  // Get user location
  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          });
        },
        (error) => {
          console.log('Location access denied or unavailable');
        }
      );
    }
  }, []);

  // Initialize camera
  useEffect(() => {
    let stream = null;

    const initCamera = async () => {
      try {
        setIsLoading(true);
        setCameraError(null);

        // Request camera access
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'user'
          },
          audio: false
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setIsLoading(false);
          
          // Auto-capture after 2 seconds once camera is ready
          setTimeout(() => {
            captureImage();
          }, 2000);
        }
      } catch (error) {
        console.error('Camera access error:', error);
        setCameraError(error.message);
        setIsLoading(false);
        
        toast.error('Camera access denied. Please allow camera access to continue.', {
          position: 'top-center',
          autoClose: 5000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        });
      }
    };

    initCamera();

    // Cleanup
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const captureImage = async () => {
    if (!videoRef.current || !canvasRef.current || isCapturing) return;

    try {
      setIsCapturing(true);

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');

      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Draw current video frame to canvas
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Convert canvas to blob
      canvas.toBlob(async (blob) => {
        if (!blob) {
          throw new Error('Failed to capture image');
        }

        // Create form data for upload
        const formData = new FormData();
        formData.append('image', blob, `capture_${Date.now()}.jpg`);
        
        if (location) {
          formData.append('location', JSON.stringify(location));
        }

        try {
          // Upload to backend
          const response = await fetch('http://localhost:5000/api/images/upload', {
            method: 'POST',
            body: formData,
          });

          if (!response.ok) {
            throw new Error('Upload failed');
          }

          const result = await response.json();
          
          setCaptureCount(prev => prev + 1);
          
          toast.success('Image captured successfully!', {
            position: 'top-center',
            autoClose: 3000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true,
          });

          console.log('Upload result:', result);

          // Optional: Capture another image after 10 seconds
          setTimeout(() => {
            captureImage();
          }, 10000);

        } catch (uploadError) {
          console.error('Upload error:', uploadError);
          toast.error('Failed to upload image. Please try again.', {
            position: 'top-center',
            autoClose: 5000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true,
          });
        } finally {
          setIsCapturing(false);
        }
      }, 'image/jpeg', 0.9);

    } catch (error) {
      console.error('Capture error:', error);
      setIsCapturing(false);
      toast.error('Failed to capture image. Please try again.', {
        position: 'top-center',
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    }
  };

  const handleManualCapture = () => {
    captureImage();
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4">
      <ToastContainer />
      
      <div className="max-w-4xl w-full">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-4">Camera Capture</h1>
          <p className="text-gray-400">
            {isLoading ? 'Initializing camera...' : 
             cameraError ? 'Camera access failed' :
             isCapturing ? 'Capturing image...' : 
             `Images captured: ${captureCount}`}
          </p>
        </div>

        <div className="relative bg-black rounded-lg overflow-hidden shadow-2xl">
          {/* Video feed */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-auto"
            style={{ display: isLoading || cameraError ? 'none' : 'block' }}
          />

          {/* Loading state */}
          {isLoading && (
            <div className="flex items-center justify-center h-96">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
                <p>Requesting camera access...</p>
              </div>
            </div>
          )}

          {/* Error state */}
          {cameraError && (
            <div className="flex items-center justify-center h-96">
              <div className="text-center px-4">
                <div className="text-red-500 text-6xl mb-4">📷</div>
                <p className="text-red-400 mb-4">{cameraError}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-lg transition-colors"
                >
                  Try Again
                </button>
              </div>
            </div>
          )}

          {/* Capture indicator */}
          {isCapturing && (
            <div className="absolute top-4 right-4">
              <div className="bg-red-600 text-white px-3 py-1 rounded-full flex items-center">
                <div className="w-2 h-2 bg-white rounded-full mr-2 animate-pulse"></div>
                Capturing...
              </div>
            </div>
          )}
        </div>

        {/* Manual capture button */}
        {!isLoading && !cameraError && (
          <div className="text-center mt-6">
            <button
              onClick={handleManualCapture}
              disabled={isCapturing}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed px-8 py-3 rounded-lg font-semibold transition-colors"
            >
              {isCapturing ? 'Capturing...' : 'Capture Now'}
            </button>
          </div>
        )}

        {/* Hidden canvas for image capture */}
        <canvas ref={canvasRef} className="hidden" />

        {/* Info section */}
        <div className="mt-8 bg-gray-800 rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">How it works:</h2>
          <ul className="space-y-2 text-gray-300">
            <li>• Camera access is requested when you visit this page</li>
            <li>• Images are automatically captured every 10 seconds</li>
            <li>• Location data is collected (if you allow it)</li>
            <li>• All images are stored securely on our servers</li>
            <li>• You can manually capture images using the button above</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default CameraCapture;
