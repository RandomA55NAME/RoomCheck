// Room-stage toolbar (upper left, one row): Instructions (help overlay),
// Controls (show/hide the on-screen walk pad) and StayFit Lab (placeholder —
// the StayFit layer arrives in a later stage). The pad button starts in the
// state the walk pad is actually in, so its first click always changes
// something visibly.

export function createRoomToolbar({ onTogglePad, padVisible }) {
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
    <ul>
      <li><b>Drag</b> to look around · <b>W A S D</b> or arrows to walk (Shift = run).</li>
      <li><b>Double-click the floor</b> to walk to that spot.</li>
      <li>Gold camera markers open the <b>listing photo</b> to compare with the 3D view.</li>
      <li>Everything is at real scale — use <b>Measure</b> in the room panel to check distances.</li>
      <li>Press <b>N</b> to switch between day and night.</li>
    </ul>`;

  function setHelp(on) {
    helpOn = on;
    help.classList.toggle('show', on);
    helpBtn.classList.toggle('on', on);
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
  }
  const padBtn = mkBtn('✥ Controls', 'Show or hide the on-screen direction pad', () => setPad(!padOn));
  padBtn.classList.toggle('on', padOn);

  // StayFit Lab: arrives in a later stage; the button states its real state.
  let labOn = false;
  const labBtn = mkBtn('✧ StayFit Lab', 'StayFit workout layer (coming in the next stage)', () => {
    labOn = !labOn;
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
    remove() {
      bar.remove();
      help.remove();
    },
  };
}
