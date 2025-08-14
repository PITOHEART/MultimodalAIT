/* global PIXI, PIXI_LIVE2D_DISPLAY */
const { Live2DModel } = PIXI_LIVE2D_DISPLAY;

const canvas = document.getElementById('stage');
const app = new PIXI.Application({
	view: canvas,
	resizeTo: window,
	backgroundAlpha: 0,
	antialias: true,
});

let model;
let ws;
const wsStatus = document.getElementById('wsStatus');

function connectWS(url = 'ws://127.0.0.1:8765') {
	try { if (ws) ws.close(); } catch {}
	ws = new WebSocket(url);
	ws.onopen = () => wsStatus.textContent = 'WS: connected';
	ws.onclose = () => wsStatus.textContent = 'WS: disconnected';
	ws.onerror = () => wsStatus.textContent = 'WS: error';
	ws.onmessage = (ev) => {
		try {
			const msg = JSON.parse(ev.data);
			if (msg.type === 'lip' && model) {
				applyLipSync(msg.value);
			}
		} catch {}
	};
}

function clamp01(v) { return Math.max(0, Math.min(1, v)); }

function applyLipSync(value) {
	// Live2D standard mouth open param
	const v = clamp01(value);
	try {
		const core = model?.internalModel?.coreModel;
		if (core) {
			const id = core.getParameterId ? 'ParamMouthOpenY' : null;
			if (id && core.setParameterValueById) {
				const cur = core.getParameterValueById(id) ?? 0;
				const next = 0.7 * v + 0.3 * cur; // simple smoothing
				core.setParameterValueById(id, next);
			}
		}
	} catch {}
}

async function loadModel(model3Path) {
	if (!model3Path) return;
	if (model) { app.stage.removeChild(model); model.destroy({ children: true }); }
	model = await Live2DModel.from(model3Path);
	model.scale.set(Math.min(window.innerWidth, window.innerHeight) * 0.0015);
	model.anchor.set(0.5, 0.5);
	model.position.set(window.innerWidth * 0.5, window.innerHeight * 0.8);
	app.stage.addChild(model);
	populateControls();
}

function populateControls() {
	const exprSelect = document.getElementById('exprSelect');
	exprSelect.innerHTML = '<option value="">(なし)</option>';
	try {
		const exps = model?.internalModel?.settings?.expressions || [];
		for (const exp of exps) {
			const opt = document.createElement('option');
			opt.value = exp.name; opt.textContent = exp.name;
			exprSelect.appendChild(opt);
		}
	} catch {}

	const groupSelect = document.getElementById('motionGroup');
	groupSelect.innerHTML = '';
	try {
		const motions = model?.internalModel?.settings?.motions || {};
		for (const group of Object.keys(motions)) {
			const opt = document.createElement('option');
			opt.value = group; opt.textContent = group;
			groupSelect.appendChild(opt);
		}
	} catch {}
}

async function applyExpressionByName(name) {
	if (!name) return;
	try {
		// pixi-live2d-display v0.5 loads expressions from settings; use motion manager
		await model.expression(name);
	} catch (e) { console.warn('expression failed', e); }
}

async function playMotion(group, index) {
	try {
		await model.motion(group, Number(index) || 0);
	} catch (e) { console.warn('motion failed', e); }
}

// UI wiring
const modelPathInput = document.getElementById('modelPath');
const loadBtn = document.getElementById('loadBtn');
const exprSelect = document.getElementById('exprSelect');
const motionGroup = document.getElementById('motionGroup');
const motionIndex = document.getElementById('motionIndex');
const playMotionBtn = document.getElementById('playMotionBtn');

loadBtn.addEventListener('click', () => loadModel(modelPathInput.value));
exprSelect.addEventListener('change', () => applyExpressionByName(exprSelect.value));
playMotionBtn.addEventListener('click', () => playMotion(motionGroup.value, motionIndex.value));

// boot
connectWS();
// Optionally preload if provided via query param ?model=...
const params = new URLSearchParams(location.search);
if (params.get('model')) {
	modelPathInput.value = params.get('model');
	loadModel(modelPathInput.value);
}
