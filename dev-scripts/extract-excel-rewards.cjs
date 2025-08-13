const XLSX = require('xlsx');
const path = require('path');

try {
  const filePath = path.join(process.cwd(), 'attached_assets', 'just_buy_nothing_rewards structure_1754511680213.xlsx');
  console.log('Reading Excel file:', filePath);
  
  const workbook = XLSX.readFile(filePath);
  const sheetNames = workbook.SheetNames;
  console.log('Available sheets:', sheetNames);
  
  // Read the first sheet
  const worksheet = workbook.Sheets[sheetNames[0]];
  const data = XLSX.utils.sheet_to_json(worksheet);
  
  console.log('Excel data:');
  console.log(JSON.stringify(data, null, 2));
  
} catch (error) {
  console.error('Error reading Excel file:', error.message);
}