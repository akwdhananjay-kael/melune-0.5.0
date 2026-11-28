/* ===== MELUNE · MASCOTS: Riri (headphone cat) and Suzzi (watermelon cat) =====
   Hand-built SVG, head and face only, transparent background. The "3D" look comes from layered radial gradients
   (light from the upper left), contact shadows, rim light and small specular highlights, so they stay sharp at any size.
   No reference images were available when these were drawn; they follow the written design brief only.
   Each call gets unique gradient ids so several can sit on one page. Motion is plain CSS (see .mc-* in style.css),
   which switches off under reduced motion; nothing depends on it. */
const Mascot=(()=>{
  let n=0;
  const riri=u=>`<svg class="mc mc-riri" viewBox="-8 0 136 120" role="img" aria-label="Riri, a cat wearing headphones" focusable="false">
<defs>
 <radialGradient id="rf${u}" cx=".34" cy=".26" r=".95"><stop offset="0" stop-color="#eef2fb"/><stop offset=".45" stop-color="#b9c6de"/><stop offset="1" stop-color="#6c7fa6"/></radialGradient>
 <radialGradient id="rm${u}" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dfe6f4"/></radialGradient>
 <radialGradient id="re${u}" cx=".5" cy=".7" r=".8"><stop offset="0" stop-color="#ffb8cc"/><stop offset="1" stop-color="#e57f9f"/></radialGradient>
 <radialGradient id="rc${u}" cx=".32" cy=".25" r=".95"><stop offset="0" stop-color="#46598c"/><stop offset=".55" stop-color="#1a2549"/><stop offset="1" stop-color="#0a0f22"/></radialGradient>
 <linearGradient id="rb${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4d82"/><stop offset="1" stop-color="#101834"/></linearGradient>
 <linearGradient id="rr${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7cf3ee"/><stop offset="1" stop-color="#1fb6b3"/></linearGradient>
 <filter id="rs${u}" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="3.2"/></filter>
</defs>
<ellipse cx="60" cy="108" rx="30" ry="5" fill="#000" opacity=".35" filter="url(#rs${u})"/>
<g class="mc-bob">
 <g class="mc-head">
  <!-- ears (behind the band) -->
  <path d="M26 58 C17 36 20 15 28 11 C36 10 48 20 53 31 Z" fill="url(#rf${u})"/>
  <path d="M94 58 C103 36 100 15 92 11 C84 10 72 20 67 31 Z" fill="url(#rf${u})"/>
  <path d="M29 47 C24 33 25 21 29 18 C34 19 41 25 45 32 Z" fill="url(#re${u})"/>
  <path d="M91 47 C96 33 95 21 91 18 C86 19 79 25 75 32 Z" fill="url(#re${u})"/>
  <!-- head -->
  <ellipse cx="60" cy="68" rx="41" ry="35" fill="url(#rf${u})"/>
  <path d="M23 70 C22 50 36 36 60 36 C84 36 98 50 97 70" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.2" stroke-linecap="round"/>
  <ellipse cx="60" cy="80" rx="19" ry="14" fill="url(#rm${u})"/>
  <!-- forehead stripes -->
  <path d="M60 36 L60 45 M52 37.5 L54 45 M68 37.5 L66 45" stroke="#7184ab" stroke-opacity=".55" stroke-width="2.4" stroke-linecap="round"/>
  <!-- face: relaxed happy closed eyes, small smile, blush -->
  <path d="M36 66 Q42 58 48 66" fill="none" stroke="#25304f" stroke-width="3.4" stroke-linecap="round"/>
  <path d="M72 66 Q78 58 84 66" fill="none" stroke="#25304f" stroke-width="3.4" stroke-linecap="round"/>
  <ellipse cx="33" cy="77" rx="6.5" ry="4" fill="#ff8fb0" opacity=".5"/><ellipse cx="87" cy="77" rx="6.5" ry="4" fill="#ff8fb0" opacity=".5"/>
  <path d="M55.5 74 Q60 79 64.5 74 Q60 71.5 55.5 74 Z" fill="#e0627f"/>
  <path d="M60 78 Q60 84 54 85 M60 78 Q60 84 66 85" fill="none" stroke="#3a4468" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M40 80 L24 77 M40 84 L25 86 M80 80 L96 77 M80 84 L95 86" stroke="#fff" stroke-opacity=".75" stroke-width="1.3" stroke-linecap="round"/>
  <!-- headphones -->
  <path d="M19 68 C14 6 106 6 101 68" fill="none" stroke="url(#rb${u})" stroke-width="8.5" stroke-linecap="round"/>
  <path d="M21 62 C20 14 100 14 99 62" fill="none" stroke="#7cf3ee" stroke-opacity=".75" stroke-width="1.6" stroke-linecap="round"/>
  <g class="mc-cup-l"><ellipse cx="17" cy="72" rx="10.5" ry="15" fill="url(#rc${u})"/><ellipse cx="17" cy="72" rx="6.2" ry="10.2" fill="none" stroke="url(#rr${u})" stroke-width="2.4"/><ellipse cx="13.2" cy="64" rx="3" ry="4.4" fill="#fff" opacity=".28"/></g>
  <g class="mc-cup-r"><ellipse cx="103" cy="72" rx="10.5" ry="15" fill="url(#rc${u})"/><ellipse cx="103" cy="72" rx="6.2" ry="10.2" fill="none" stroke="url(#rr${u})" stroke-width="2.4"/><ellipse cx="99.2" cy="64" rx="3" ry="4.4" fill="#fff" opacity=".28"/></g>
 </g>
 <!-- sound waves -->
 <g class="mc-waves" fill="none" stroke="#7cf3ee" stroke-linecap="round">
  <path class="w1" d="M2 62 Q-1 72 2 82" stroke-width="2.4"/><path class="w2" d="M-3 56 Q-8 72 -3 88" stroke-width="2"/>
  <path class="w1" d="M118 62 Q121 72 118 82" stroke-width="2.4"/><path class="w2" d="M123 56 Q128 72 123 88" stroke-width="2"/>
  <g class="n"><ellipse cx="104.5" cy="23" rx="3.4" ry="2.6" transform="rotate(-20 104.5 23)" fill="#7cf3ee" stroke="none"/><path d="M107.4 22 V9.5 q5 .6 6 6.5" stroke-width="2"/></g>
 </g>
</g></svg>`;

  const suzzi=u=>`<svg class="mc mc-suzzi" viewBox="0 0 120 120" role="img" aria-label="Suzzi, a cat in a watermelon hood" focusable="false">
<defs>
 <radialGradient id="sg${u}" cx=".32" cy=".24" r=".95"><stop offset="0" stop-color="#7fe08a"/><stop offset=".5" stop-color="#2fa65a"/><stop offset="1" stop-color="#15683a"/></radialGradient>
 <radialGradient id="sw${u}" cx=".5" cy=".3" r=".85"><stop offset="0" stop-color="#f4ffe0"/><stop offset="1" stop-color="#cfe9a8"/></radialGradient>
 <radialGradient id="sp${u}" cx=".35" cy=".25" r=".95"><stop offset="0" stop-color="#ff9aa6"/><stop offset=".55" stop-color="#f2506b"/><stop offset="1" stop-color="#c42a4c"/></radialGradient>
 <radialGradient id="sf${u}" cx=".36" cy=".26" r=".95"><stop offset="0" stop-color="#fffaf0"/><stop offset=".5" stop-color="#ffe6c9"/><stop offset="1" stop-color="#e8b88f"/></radialGradient>
 <radialGradient id="se${u}" cx=".5" cy=".7" r=".8"><stop offset="0" stop-color="#ffc2cf"/><stop offset="1" stop-color="#f08aa3"/></radialGradient>
 <radialGradient id="si${u}" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#4a3326"/><stop offset="1" stop-color="#1a110c"/></radialGradient>
 <filter id="ss${u}" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="3.2"/></filter>
</defs>
<ellipse cx="60" cy="109" rx="30" ry="5" fill="#000" opacity=".35" filter="url(#ss${u})"/>
<g class="mc-float"><g class="mc-tilt">
 <!-- hood: rind, pale rind edge, flesh -->
 <circle cx="60" cy="63" r="50" fill="url(#sg${u})"/>
 <path d="M60 13 L60 24 M26 28 L32 36 M94 28 L88 36 M12 56 L22 58 M108 56 L98 58" stroke="#0f5a30" stroke-opacity=".55" stroke-width="3.2" stroke-linecap="round"/>
 <circle cx="60" cy="63" r="43.5" fill="url(#sw${u})"/>
 <circle cx="60" cy="63" r="40" fill="url(#sp${u})"/>
 <!-- seeds -->
 <g fill="url(#si${u})"><path d="M24 50 q3 -7 6 0 q-3 6 -6 0z" transform="rotate(-25 27 50)"/><path d="M96 50 q3 -7 6 0 q-3 6 -6 0z" transform="rotate(25 99 50)"/><path d="M19 70 q3 -7 6 0 q-3 6 -6 0z" transform="rotate(-8 22 70)"/><path d="M101 70 q3 -7 6 0 q-3 6 -6 0z" transform="rotate(8 104 70)"/><path d="M34 90 q3 -7 6 0 q-3 6 -6 0z" transform="rotate(35 37 90)"/><path d="M80 90 q3 -7 6 0 q-3 6 -6 0z" transform="rotate(-35 83 90)"/><path d="M57 98 q3 -7 6 0 q-3 6 -6 0z" transform="rotate(180 60 98)"/></g>
 <g fill="#fff" opacity=".55"><ellipse cx="26.5" cy="49" rx=".9" ry="1.6" transform="rotate(-25 26.5 49)"/><ellipse cx="97.5" cy="49" rx=".9" ry="1.6" transform="rotate(25 97.5 49)"/><ellipse cx="21.5" cy="69" rx=".9" ry="1.6"/><ellipse cx="102.5" cy="69" rx=".9" ry="1.6"/></g>
 <!-- ears through the hood -->
 <path d="M31 46 C24 27 29 12 37 10 C45 11 54 20 57 30 Z" fill="url(#sf${u})"/>
 <path d="M89 46 C96 27 91 12 83 10 C75 11 66 20 63 30 Z" fill="url(#sf${u})"/>
 <path d="M34 40 C30 28 33 19 37 17 C42 19 47 24 50 30 Z" fill="url(#se${u})"/>
 <path d="M86 40 C90 28 87 19 83 17 C78 19 73 24 70 30 Z" fill="url(#se${u})"/>
 <g class="mc-face">
  <ellipse cx="60" cy="66" rx="31" ry="28" fill="url(#sf${u})"/>
  <path d="M33 66 C33 48 44 40 60 40 C76 40 87 48 87 66" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>
  <!-- big playful eyes -->
  <g class="mc-eyes"><ellipse cx="47" cy="63" rx="6.4" ry="7.6" fill="url(#si${u})"/><ellipse cx="73" cy="63" rx="6.4" ry="7.6" fill="url(#si${u})"/>
  <circle cx="44.8" cy="60" r="2.5" fill="#fff"/><circle cx="70.8" cy="60" r="2.5" fill="#fff"/><circle cx="49.6" cy="66.4" r="1.2" fill="#fff" opacity=".85"/><circle cx="75.6" cy="66.4" r="1.2" fill="#fff" opacity=".85"/></g>
  <ellipse cx="38" cy="75" rx="5.6" ry="3.5" fill="#ff7f9c" opacity=".5"/><ellipse cx="82" cy="75" rx="5.6" ry="3.5" fill="#ff7f9c" opacity=".5"/>
  <path d="M56.8 72 Q60 76 63.2 72 Q60 70 56.8 72 Z" fill="#e0627f"/>
  <path d="M60 75 Q60 80 55 80.6 M60 75 Q60 80 65 80.6" fill="none" stroke="#7a4a3a" stroke-width="2" stroke-linecap="round"/>
  <path d="M58.2 80.6 Q60 86.5 62.6 80.8 Z" fill="#ff7f9c"/>
  <path d="M39 72 L27 69 M39 76 L28 78 M81 72 L93 69 M81 76 L92 78" stroke="#fff" stroke-opacity=".85" stroke-width="1.2" stroke-linecap="round"/>
 </g>
</g></g></svg>`;

  /* kind: 'riri' | 'suzzi' */
  const make=kind=>{const u=++n;return kind==='suzzi'?suzzi(u):riri(u)};
  return{make,toString:()=>''};
})();
