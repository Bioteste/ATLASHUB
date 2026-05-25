function isServerMode(config) {
  return config && config.mode === 'SERVER';
}

function isTerminalMode(config) {
  return config && config.mode === 'TERMINAL';
}

function needsSetup(config) {
  return !config || !config.configured || !config.mode;
}

module.exports = { isServerMode, isTerminalMode, needsSetup };
