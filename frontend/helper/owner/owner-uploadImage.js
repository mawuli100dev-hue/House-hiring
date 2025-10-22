/**
 * Handles the logic for uploading an image through a form submission.
 * @param {HTMLFormElement} uploadForm - The form element used for image upload.
 */
function uploadedImageLogic(uploadForm) {
  uploadForm.addEventListener('submit', async function (e) {
    e.preventDefault();

    const formData = new FormData();
    const fileInput = document.getElementById('image-upload');

    if (!fileInput.files[0]) {
      alert('Veuillez sélectionner un fichier');
      return;
    }

    formData.append('file', fileInput.files[0]);

    try {
      const response = await fetch(host + 'upload', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();

        if (response.status === 401 || response.status === 403) {
          alert("Erreur d'authentification, redirection vers la page d'erreur");
          window.location.href = ownerError;
        } else {
          throw new Error(
            errorData.message || "Erreur lors de l'upload du fichier"
          );
        }
      }

      const result = await response.json();
      alert('✅ Upload réussi');

      const uploadedImage = document.getElementById('uploaded-image');
      uploadedImage.src = result.imageUrl;
      uploadedImage.classList.remove('hidden');
      uploadedImage.classList.add('visible');
      uploadForm.reset();
    } catch (error) {
      alert(error.message);
    }
  });
}
