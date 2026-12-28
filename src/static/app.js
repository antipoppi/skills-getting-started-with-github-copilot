document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function createParticipantItem(activityName, participant, activityCard) {
    const participantItem = document.createElement("li");
    const participantName = document.createElement("span");
    participantName.textContent = participant;

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-participant";
    deleteButton.textContent = "🗑️";
    deleteButton.title = `Unregister ${participant}`;
    deleteButton.setAttribute("aria-label", `Unregister ${participant}`);

    deleteButton.addEventListener("click", async () => {
      try {
        const response = await fetch(
          `/activities/${encodeURIComponent(activityName)}/unregister?email=${encodeURIComponent(participant)}`,
          { method: "DELETE" }
        );
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.detail || "Failed to unregister participant");
        }

        participantItem.remove();
        const availability = activityCard.querySelector(".availability");
        const currentSpots = Number.parseInt(availability.dataset.spots, 10) + 1;
        availability.dataset.spots = currentSpots;
        availability.textContent = `${currentSpots} spots left`;
      } catch (error) {
        messageDiv.textContent = error.message;
        messageDiv.className = "message error";
        messageDiv.classList.remove("hidden");
        console.error("Error unregistering participant:", error);
      }
    });

    participantItem.append(participantName, deleteButton);
    return participantItem;
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";
        activityCard.dataset.activityName = name;

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> <span class="availability" data-spots="${spotsLeft}">${spotsLeft} spots left</span></p>
          <div class="participants-section">
            <p class="participants-title"><strong>Participants:</strong></p>
            <ul class="participants-list"></ul>
          </div>
        `;

        const participantsList = activityCard.querySelector(".participants-list");
        details.participants.forEach((participant) => {
          participantsList.appendChild(
            createParticipantItem(name, participant, activityCard)
          );
        });

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "message success";
        signupForm.reset();

        const activityCard = Array.from(
          activitiesList.querySelectorAll(".activity-card")
        ).find((card) => card.dataset.activityName === activity);

        if (activityCard) {
          activityCard
            .querySelector(".participants-list")
            .appendChild(createParticipantItem(activity, email, activityCard));

          const availability = activityCard.querySelector(".availability");
          const currentSpots = Number.parseInt(availability.dataset.spots, 10) - 1;
          availability.dataset.spots = currentSpots;
          availability.textContent = `${currentSpots} spots left`;
        }
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "message error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "message error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
