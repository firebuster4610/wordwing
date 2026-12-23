// Simple, stable picture cues for the quick board and the practice examples.
const pictures={
 yes:'<circle cx="40" cy="40" r="34" fill="#c4f3df"/><path d="M22 40l12 12 25-26" stroke="#07855c" stroke-width="9"/>',
 no:'<circle cx="40" cy="40" r="34" fill="#ffe0dd"/><path d="M26 26l28 28M54 26L26 54" stroke="#d6484b" stroke-width="9"/>',
 stop:'<path d="M27 5h26l22 22v26L53 75H27L5 53V27Z" fill="#e14d51"/><path d="M25 38V25a4 4 0 018 0v11-17a4 4 0 018 0v17-14a4 4 0 018 0v16-9a4 4 0 018 0v15c0 22-25 25-33 7l-7-12q-1-7 5-4l6 7" fill="white" stroke="white" stroke-width="2"/>',
 help:'<circle cx="40" cy="40" r="33" fill="#ef735d"/><circle cx="40" cy="40" r="25" stroke="#fff" stroke-width="16" stroke-dasharray="18 21.27" transform="rotate(24 40 40)" stroke-linecap="butt"/><circle cx="40" cy="40" r="15" fill="#dceeff" stroke="#da5646" stroke-width="3"/><circle cx="40" cy="40" r="33" stroke="#da5646" stroke-width="3"/>',
 more:'<circle cx="40" cy="40" r="34" fill="#d9ebff"/><path d="M40 21v38M21 40h38" stroke="#2869de" stroke-width="9"/>',
 done:'<rect x="11" y="16" width="58" height="57" rx="12" fill="#daf3ea" stroke="#3b9c82" stroke-width="4"/><rect x="23" y="7" width="34" height="17" rx="7" fill="#3b9c82"/><path d="M24 45l11 10 21-21" stroke="#217c64" stroke-width="7"/>',
 break:'<circle cx="40" cy="40" r="34" fill="#e7dfff"/><path d="M30 25v30m20-30v30" stroke="#7950c8" stroke-width="11"/>',
 water:'<path d="M12 9h56l-7 62H19Z" fill="#e3f6ff"/><path d="M16 30q13-6 24 0t23 0l-5 38H21Z" fill="#65c7fc"/><path d="M12 9h56l-7 62H19Z" stroke="#317dbf" stroke-width="4"/><path d="M26 39l2 18" stroke="white" stroke-width="5"/><circle cx="48" cy="49" r="4" fill="#d7f3ff"/>',
 bathroom:'<rect x="5" y="7" width="23" height="39" rx="5" fill="#b7dcff" stroke="#327abc" stroke-width="4"/><path d="M16 43h55q-2 15-18 18l5 11H24l4-15Q17 54 16 43Z" fill="#e7f6ff" stroke="#327abc" stroke-width="4"/><path d="M12 16h7m14 21h35" stroke="#327abc" stroke-width="5"/>',
 hungry:'<path d="M40 26Q19 13 10 32C2 52 23 78 38 70Q40 68 43 70C60 79 80 46 69 29Q60 16 40 26" fill="#ef5853"/><path d="M40 29Q40 15 33 9" stroke="#805032" stroke-width="5"/><path d="M42 22Q42 4 65 7Q62 23 42 22" fill="#43ab66"/><path d="M18 43q-1-8 6-11" stroke="#ffbcb5" stroke-width="5"/>',
 hurt:'<g transform="rotate(-43 40 40)"><rect x="1" y="26" width="78" height="28" rx="14" fill="#ffc177" stroke="#cf7936" stroke-width="3"/><rect x="27" y="27" width="26" height="26" rx="4" fill="#ffe4ad"/><path d="M15 37v.2m6 6v.2m39-6v.2m6 6v.2" stroke="#bd7336" stroke-width="3"/></g><path d="M49 13v10m-5-5h10M59 57v14m-7-7h14" stroke="#ea6759" stroke-width="5"/>',
 love:'<path d="M40 70C-29 28 21-10 40 23C59-10 109 28 40 70" fill="#f65c83"/><path d="M17 31q1-8 9-8" stroke="#ffb3c3" stroke-width="6"/>',
 mat:'<path d="M18 15H71L60 63H7Z" fill="#f0965c" stroke="#bf5927" stroke-width="3"/><path d="M24 22H62L54 55H16Z" stroke="#ffe4aa" stroke-width="5"/><path d="M22 9l-1 5m10-5-1 5m10-5-1 5m10-5-1 5m10-5-1 5m10-5-1 5M13 64l-1 6m10-6-1 6m10-6-1 6m10-6-1 6m10-6-1 6m10-6-1 6" stroke="#bf5927" stroke-width="3"/>',
 cat:'<path d="M12 39L10 7l20 13q10-3 20 0L70 7l-2 32C83 84-2 84 12 39Z" fill="#ffb653"/><path d="M27 41v2m26-2v2" stroke="#432c37" stroke-width="6"/><path d="M36 50h8l-4 5Z" fill="#854e4e"/><path d="M4 48l15 3M4 60l15-3m57-9-15 3m15 9-15-3M40 54q-4 7-9 3m9-3q4 7 9 3" stroke="#714548" stroke-width="2.7"/>',
 dog:'<rect x="14" y="12" width="52" height="59" rx="23" fill="#f4bd7e"/><path d="M30 14Q3 4 3 43Q14 60 30 14M50 14Q77 4 77 43Q66 60 50 14" fill="#9d5733"/><path d="M27 36v2m26-2v2" stroke="#2e2530" stroke-width="6"/><rect x="35" y="50" width="12" height="23" rx="6" fill="#fd7773"/><ellipse cx="40" cy="54" rx="16" ry="10" fill="#fff4da"/><ellipse cx="40" cy="47" rx="8" ry="5" fill="#402e2e"/>',
 sun:'<g stroke="#ee9407" stroke-width="6"><path d="M40 5v7m0 56v7M5 40h7m56 0h7M15 15l5 5m40 40 5 5M15 65l5-5m40-40 5-5"/></g><circle cx="40" cy="40" r="21" fill="#ffcc45"/>',
 map:'<path fill="#fff7d3" d="M6 18l23-8 23 8 22-8v52l-22 8-23-8-23 8Z"/><path fill="#8fdaba" d="M6 18l23-8 23 8 22-8v21L42 46 6 33ZM6 49l23 4 23-4 22 1v12l-22 8-23-8-23 8Z"/><path stroke="#337ba3" stroke-width="4" d="M6 18l23-8 23 8 22-8v52l-22 8-23-8-23 8ZM29 10v52m23-44v52"/><path d="M39 48C-2-2 79-2 39 48" fill="#e84e52"/><circle cx="39" cy="23" r="5" fill="white"/>'
};
function picture(id){
 return '<svg viewBox="0 0 80 80" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+pictures[id]+'</svg>';
}
