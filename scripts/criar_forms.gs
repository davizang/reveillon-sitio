/**
 * Cria o formulário de inscrição do Réveillon no Sítio.
 * Como usar: abra https://script.google.com → Novo projeto → apague tudo,
 * cole este arquivo → Salvar → Executar (função criarFormulario) → autorizar.
 * Os links aparecem em "Registro de execução".
 */
function criarFormulario() {
  const form = FormApp.create('Inscrição: Réveillon no Sítio (31/12 a 03/01)');
  form.setDescription(
    'Preencha para a gente montar a escala de tarefas e os sorteios.\n' +
    'Uma resposta por pessoa.'
  );
  form.setCollectEmail(false);
  form.setLimitOneResponsePerUser(false);
  form.setAllowResponseEdits(true);
  form.setConfirmationMessage('Inscrição feita! Nos vemos na virada.');

  form.addTextItem()
    .setTitle('Nome e sobrenome')
    .setHelpText('Ex.: Samuel Lunardi')
    .setRequired(true);

  form.addCheckboxItem()
    .setTitle('Quais dias você vai estar no sítio?')
    .setChoiceValues(['31/12', '01/01', '02/01', '03/01'])
    .setRequired(true);

  form.addMultipleChoiceItem()
    .setTitle('Categoria')
    .setChoiceValues(['Jovem', 'Jovem há mais tempo'])
    .setRequired(true);

  form.addMultipleChoiceItem()
    .setTitle('Sexo')
    .setHelpText('Usado só para montar a escala da cozinha e do churrasco.')
    .setChoiceValues(['Feminino', 'Masculino'])
    .setRequired(true);

  form.addTextItem()
    .setTitle('WhatsApp')
    .setHelpText('Para mandar o resultado do sorteio no privado.')
    .setRequired(true);

  form.addTextItem()
    .setTitle('Alguma restrição alimentar ou alergia?')
    .setRequired(false);

  // Planilha de respostas
  const planilha = SpreadsheetApp.create('Respostas: Réveillon no Sítio');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, planilha.getId());

  Logger.log('LINK PARA O SITE (mande para o Claude): ' + form.getPublishedUrl());
  Logger.log('Editar o formulário: ' + form.getEditUrl());
  Logger.log('Planilha de respostas: ' + planilha.getUrl());
}
