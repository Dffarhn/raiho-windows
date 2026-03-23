'use strict';
let addon = {};
if (process.platform === 'win32') {
  try {
    addon = require('./build/Release/virtual_desktop_win.node');
  } catch (_) {}
}
module.exports = addon;
