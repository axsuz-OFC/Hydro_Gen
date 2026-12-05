// 🌟 AI එක Select කරන Function එක
function selectAI(modelName) {
  // තෝරාගත්ත AI එක Local Storage එකේ සේව් කරනවා
  localStorage.setItem('selectedAI', modelName);
  
  // ඊට පස්සේ Chat පිටුවට යනවා
  window.location.href = 'index.html';
}
