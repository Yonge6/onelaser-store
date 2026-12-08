/* Which popups of ours are open (lib.js, useFocusTrap, keeps this list). A file of its own, without imports, so code
   that only needs to ask (shopify/oldtheme.js) does not pull in the rest of lib.js. */
// Open dialogs, innermost last. Only the top one handles Tab and Escape, so a quote form opened from the finder
// dialog is not fought over by both.
export const dialogs = [];
/** True when el is the dialog on top (or no trapped dialog is open). Use it to guard Escape handlers. */
export const isTopDialog = (el) => !dialogs.length || dialogs[dialogs.length - 1] === el;
/** True while any focus-trapped dialog is open. */
export const dialogOpen = () => dialogs.length > 0;
