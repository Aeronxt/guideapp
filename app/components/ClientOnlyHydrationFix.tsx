"use client";

import { useEffect } from 'react';

export function ClientOnlyHydrationFix() {
  useEffect(() => {
    // Comprehensive list of browser extension attributes that cause hydration issues
    const extensionAttributes = [
      'bis_skin_checked',
      'bis_register',
      '__processed_d2a94358-7857-4541-8cfc-574a52900378__',
      'cz-shortcut-listen', 
      'data-new-gr-c-s-check-loaded',
      'data-gr-ext-installed',
      'data-lt-installed',
      'data-grammarly-shadow-root',
      'data-grammarly-extension-installed',
      'data-1p-ignore',
      'data-lastpass-icon-root',
      'data-dashlane-rid',
      'data-bitwarden-watching',
      'spellcheck',
      'autocomplete',
      'data-ms-editor',
      'data-adblock-key'
    ];

    // Function to remove extension attributes
    function removeExtensionAttributes(element: Element) {
      if (!element || !element.hasAttribute) return;
      
      extensionAttributes.forEach(attr => {
        if (element.hasAttribute(attr)) {
          element.removeAttribute(attr);
        }
      });
    }

    // Clean up immediately after component mount
    function cleanupExtensionAttributes() {
      if (typeof document !== 'undefined') {
        removeExtensionAttributes(document.documentElement);
        removeExtensionAttributes(document.body);
        
        // Also clean up any existing elements
        document.querySelectorAll('*').forEach(removeExtensionAttributes);
      }
    }

    // Clean up immediately
    cleanupExtensionAttributes();

    // Set up MutationObserver to watch for attribute changes
    let observer: MutationObserver | null = null;
    
    if (typeof window !== 'undefined' && window.MutationObserver) {
      observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.type === 'attributes') {
            const attributeName = mutation.attributeName;
            if (attributeName && extensionAttributes.includes(attributeName)) {
              const target = mutation.target as Element;
              if (target && target.hasAttribute && target.hasAttribute(attributeName)) {
                target.removeAttribute(attributeName);
              }
            }
          }
          
          // Handle added nodes
          if (mutation.type === 'childList') {
            mutation.addedNodes.forEach((node) => {
              if (node.nodeType === Node.ELEMENT_NODE) {
                removeExtensionAttributes(node as Element);
                // Clean children as well
                const element = node as Element;
                if (element.querySelectorAll) {
                  element.querySelectorAll('*').forEach(removeExtensionAttributes);
                }
              }
            });
          }
        });
      });

      // Start observing
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: extensionAttributes,
        childList: true,
        subtree: true
      });

      // Also observe document.body when it becomes available
      if (document.body) {
        observer.observe(document.body, {
          attributes: true,
          attributeFilter: extensionAttributes,
          childList: true,
          subtree: true
        });
      }
    }

    // Cleanup function
    return () => {
      if (observer) {
        observer.disconnect();
      }
    };
  }, []);

  // This component doesn't render anything
  return null;
}