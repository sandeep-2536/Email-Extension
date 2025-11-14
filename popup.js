// popup.js 

const MAX_RETRIES = 3;
const BASE_WAIT_TIME_MS = 1000;


const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Sends the email text to the backend for summarization using the fetch API, 
 * implementing exponential backoff for server errors.
 * * @param {string} emailText The text content of the email to summarize.
 * @returns {Promise<string>} The summary text or an error message.
 */
async function summarizeWithBackend(emailText) {
  const BACKEND_URL = "http://localhost:8080/summarize";

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(BACKEND_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ emailText }),
      });

      const data = await response.json();

      if (response.ok) {
        // Success (HTTP 200-299)
        console.log(`Backend response (Attempt ${attempt}):`, data);
        return data.summary;
      } 
      
      // Handle server overload or rate limit errors specifically
      else if (response.status === 429 || response.status === 503 || data.error?.message?.includes("overloaded")) {
        if (attempt < MAX_RETRIES) {
          // Calculate wait time: 1s, 2s, 4s...
          const waitTime = BASE_WAIT_TIME_MS * Math.pow(2, attempt - 1); 
          console.warn(`Model overloaded (Attempt ${attempt}). Retrying in ${waitTime / 1000}s...`);
          
          // Update the UI to show the user that a retry is happening
          document.getElementById("summary").textContent = `Server busy. Retrying in ${waitTime / 1000} seconds...`;
          
          await sleep(waitTime);
          continue; // Continue to the next loop iteration (retry)
        } else {
          // Max retries reached
          return "Error: The AI model is currently overloaded after multiple retries. Please wait a minute and try again.";
        }
      } 
      

      else {
        console.error("Backend error response:", data);
        const errorMessage = data.error || data.message || "Failed to get summary";
        return "Error: " + errorMessage;
      }
    } catch (error) {

      console.error("Network error or failed to connect:", error);
      return "Error: Could not reach backend at localhost:8080. Check your server.js and make sure it is running.";
    }
  }
  // Should not be reached, but included for safety
  return "Error: Summarization failed after all retries.";
}

document.getElementById("summarizeBtn").addEventListener("click", () => {
  const summaryElement = document.getElementById("summary");
  summaryElement.textContent = "Loading email content...";

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    
    if (!tabs || tabs.length === 0) {
        summaryElement.textContent = "Error: No active tab found.";
        return;
    }

    // Send message to content.js
    chrome.tabs.sendMessage(tabs[0].id, { action: "getEmailBody" }, async (response) => {
      
   
      if (chrome.runtime.lastError) {
          summaryElement.textContent = "Error: Content script failed to respond. Are you on a Gmail page?";
          console.error(chrome.runtime.lastError.message);
          return;
      }

      if (response && response.emailBody) {
        summaryElement.textContent = "Summarizing with Gemini API...";
        const summary = await summarizeWithBackend(response.emailBody);
        summaryElement.textContent = summary;
      } else {
        summaryElement.textContent = "Failed to get email content. Please make sure an email is open.";
      }
    });
  });
});