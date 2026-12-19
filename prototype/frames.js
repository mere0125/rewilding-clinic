// Fixed cameras for the presentation. These are all views of the live scenes.
export const frames = {
  cover:       {place:'clinic', mode:'exchange', camera:'hero', elapsed:24, label:'Lin and the living tank'},
  street:      {place:'block', mode:'overview', camera:'street', label:'Clinic frontage, Warren Court'},
  courtyard:   {place:'block', mode:'overview', camera:'courtyard', label:'Shared courtyard, Warren Court'},
  gallery:     {place:'block', mode:'overview', camera:'gallery', label:'Thermal exchange gallery'},
  inventory:   {place:'room', mode:'inventory', camera:'inventory', inventory:'before', label:'Room inventory before departure'},
  restored:    {place:'room', mode:'inventory', camera:'inventory', inventory:'after', label:'Replacement plant in the original pot'},
  winter:      {place:'room', mode:'seasons', camera:'seasonal', season:'winter', label:'Room 001 during winter cold'},
  summer:      {place:'room', mode:'seasons', camera:'seasonal', season:'summer', label:'The same window in a heat wave'},
  exchange:    {place:'clinic', mode:'exchange', camera:'exchange', elapsed:24, label:'Both garment circuits to the tank'},
  garment:     {place:'clinic', mode:'exchange', camera:'cooling', elapsed:30, label:'Ports and connections on the dormancy garment'},
  handover:    {place:'clinic', mode:'exchange', camera:'exchange', elapsed:30, label:'Back circuit transferred to clinic equipment'},
  starter:     {place:'block', mode:'kitchen', camera:'starter', elapsed:24, label:'Shared starter during dormancy'},
  meal:        {place:'block', mode:'meal', camera:'kitchen', elapsed:57, label:'Lin’s first meal after waking'},
  rice:        {place:'block', mode:'meal', camera:'kitchen', elapsed:57, dough:'slow', label:'Plain rice while the dough keeps fermenting'},
  living:      {place:'living', mode:'environment', camera:'overview', elapsed:24, airRoute:'root', label:'Lin’s ward and the maintained planted filter'},
  filter:      {place:'living', mode:'environment', camera:'filter', elapsed:24, airRoute:'root', label:'The complete planted filter unit'},
  airflow:     {place:'living', mode:'environment', camera:'airflow', elapsed:24, airRoute:'root', label:'Return-air filter path with independent fresh air'},
  wardservice: {place:'living', mode:'environment', camera:'inspection', elapsed:24, airRoute:'root', inspection:true, label:'The ward before and during service bypass'},
  bypass:      {place:'living', mode:'environment', camera:'airflow', elapsed:24, airRoute:'bypass', label:'Service bypass with fresh-air supply maintained'},
  ward:        {place:'living', mode:'environment', camera:'ward', elapsed:24, airRoute:'root', label:'The same dormancy room during Lin’s stay'},
  // Legacy presentation links now resolve to the replacement third department.
  nursery:     {place:'living', mode:'environment', camera:'overview', elapsed:24, airRoute:'root', label:'Living Environments'},
  rootroom:    {place:'living', mode:'environment', camera:'airflow', elapsed:24, airRoute:'bypass', label:'Living Environments during filter service'},
  booking:     {place:'room', mode:'booking', camera:'notice', label:'The booking notice at home', evidence:true},
  clinic:      {place:'clinic', mode:'exchange', camera:'exchange', elapsed:30, label:'The working thermal model', evidence:true},
  record:      {place:'clinic', mode:'records', camera:'records', elapsed:57, label:'The timestamped handover record', evidence:true}
};
