chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getEmailBody') {
    let emailBody = '';

  
    const selectors = [
      '.ii.gt',       
      '.a3s.aXjCH',    
      'div[role="main"] .a3s', 
      '.gs',            
      'div[role="listitem"] .a3s' 
    ];

    for (const selector of selectors) {
      const elem = document.querySelector(selector);
      // Check for a minimum length (e.g., 50 chars) to skip empty or signature blocks
      if (elem && elem.innerText.trim().length > 50) { 
        emailBody = elem.innerText.trim();
        break;
      }
    }

    // Debug log
    console.log('Extracted Email Body (first 100 chars):', emailBody.substring(0, 100));
    
    sendResponse({ emailBody });
  }
 
  return true; 
});