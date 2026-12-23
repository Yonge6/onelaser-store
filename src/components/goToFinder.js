/** "Find my machine" from anywhere (header, listing, assistant): opens the finder in a popup over the current page, so the visitor
    never loses their place. A file of its own: the menu needs only this line of the finder, on every page. */
export function goToFinder() {
  window.dispatchEvent(new Event("onelaser:finder-open"));
}
