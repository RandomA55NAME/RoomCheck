// Room-stage toolbar (upper left, one row): Instructions (help overlay),
// Controls (show/hide the on-screen walk pad) and StayFit Lab (the room
// simulator). Opening one panel closes the others, so only one of
// Instructions / Controls-pad / StayFit is on screen at a time. The pad
// button starts in the state the walk pad is actually in, so its first click
// always changes something visibly.

export function createRoomToolbar({ onTogglePad, padVisible, onStayFit }) {
  const bar = document.createElement('div');
  bar.className = 'room-toolbar';

  // Instructions overlay: the same help text that the stage toast gives on
  // entry, kept on screen until dismissed.
  const help = document.createElement('div');
  help.className = 'room-help';
  help.setAttribute('role', 'dialog');
  help.setAttribute('aria-label', 'How to use the room view');
  help.innerHTML = `
    <div class="room-help-head">
      <b>How to use this room</b>
      <button type="button" class="room-help-close" title="Close instructions">✕</button>
    </div>
    <ul class="room-help-keys">
      <li><span class="k">Drag</span>Look around</li>
      <li><span class="k">W A S D</span>Walk</li>
      <li><span class="k">↑ / ↓</span>Look up / down</li>
      <li><span class="k">← / →</span>Turn left / right</li>
      <li><span class="k">Double-click</span>Move to a spot</li>
      <li><span class="k">Shift</span>Move faster</li>
      <li><span class="k">M</span>Measure</li>
      <li><span class="k">N</span>Day / night</li>
      <li><span class="k">📷 Photo icon</span>Compare photo</li>
    </ul>`;

  function setHelp(on) {
    helpOn = on;
    help.classList.toggle('show', on);
    helpBtn.classList.toggle('on', on);
    // Opening Instructions closes the other tools (and vice versa).
    if (on) {
      if (padOn) setPad(false);
      if (labOn && onStayFit) onStayFit(false);
    }
  }
  let helpOn = false;

  const helpBtn = mkBtn('ⓘ Instructions', 'Show or hide the instructions', () => setHelp(!helpOn));
  help.querySelector('.room-help-close').addEventListener('click', () => setHelp(false));

  // Controls: toggles the walk pad. The initial state mirrors reality.
  let padOn = !!padVisible();
  function setPad(on) {
    padOn = on;
    padBtn.classList.toggle('on', on);
    onTogglePad(on);
    // Showing the pad closes the other panels.
    if (on) {
      if (helpOn) setHelpOnly(false);
      if (labOn && onStayFit) onStayFit(false);
    }
  }
  // Close the help card without re-entering setHelp's mutual-exclusion logic.
  function setHelpOnly(on) {
    helpOn = on;
    help.classList.toggle('show', on);
    helpBtn.classList.toggle('on', on);
  }
  // Pad off without the mutual-exclusion logic (used when the Lab takes over).
  function setPadQuiet(on) {
    padOn = on;
    padBtn.classList.toggle('on', on);
    onTogglePad(on);
  }
  const padBtn = mkBtn('✥ Controls', 'Show or hide the on-screen direction pad', () => setPad(!padOn));
  padBtn.classList.toggle('on', padOn);

  // StayFit Lab: opens/closes the lab via the stage; the button mirrors the
  // lab's real open state (onStayFit returns it).
  let labOn = false;
  const labBtn = mkBtn('✧ StayFit Lab', 'Open the StayFit room simulator', () => {
    if (!labOn) {
      // Opening the lab hides the other tools; their states stay remembered
      // so re-toggling them brings each back.
      if (helpOn) setHelpOnly(false);
      if (padOn) setPad(false);
    }
    const on = onStayFit ? onStayFit(!labOn) : false;
    labOn = !!on;
    labBtn.classList.toggle('on', labOn);
  });

  bar.append(helpBtn, padBtn, labBtn);

  function mkBtn(text, title, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.title = title;
    b.addEventListener('click', onClick);
    return b;
  }

  return {
    el: bar,
    helpEl: help,
    // The stage calls this when it (re)builds the pad, so the button keeps
    // matching what's actually on screen.
    syncPad(visible) {
      padOn = !!visible;
      padBtn.classList.toggle('on', padOn);
    },
    setHelpVisible(on) {
      setHelp(!!on);
    },
    // The stage calls this when the lab opens/closes by other means
    // (its own ✕), so the button always mirrors the real state.
    syncStayFit(on) {
      labOn = !!on;
      labBtn.classList.toggle('on', labOn);
    },
    // The stage calls this when the lab opens by any route: hide the other
    // floating tools so the Lab owns the screen.
    closeOthersForLab() {
      if (helpOn) setHelpOnly(false);
      if (padOn) setPadQuiet(false);
    },
    remove() {
      bar.remove();
      help.remove();
    },
  };
}
