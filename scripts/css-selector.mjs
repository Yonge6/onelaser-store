/** Where the pseudo-element of the element a selector is about starts (-1: none). Only outside brackets: ":not(:placeholder-shown)" and
    ":is(a::before)" hold none of it. */
export function pseudoElement(s) {
  let deep = 0;
  for (let i = 0; i < s.length; i += 1) {
    if (s[i] === "\\") i += 1;
    else if ("([".includes(s[i])) deep += 1;
    else if (")]".includes(s[i])) deep -= 1;
    else if (s[i] === ":" && !deep) {
      if (s[i + 1] === ":" || /^:(before|after|first-line|first-letter)(?![\w-])/.test(s.slice(i))) return i;
    }
  }
  return -1;
}
