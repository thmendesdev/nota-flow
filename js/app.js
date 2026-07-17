function notaFlowApp() {
    return {
        activeTab: 'dashboard',
        simulating: false,
        showSimulationLogs: false,
        simulationProgress: 0,
        simulationLogs: [],
        totalFaturado: 24500.00,
        
        searchQuery: '',
        selectedCity: 'Todas',

        activeModal: null,
        selectedNotaModal: null,

        toasts: [],

        integrations: {
            asaas: true,
            mercadopago: false,
            whatsapp: true
        },

        fiscalSettings: {
            cidade: 'Cariacica - ES',
            cnae: '6202-3/00 (Desenvolvimento de Software)',
            codigoServico: '17.06',
            aliquotaIss: '5.0%'
        },
        certificateName: 'cert_agencia_vix.pfx',
        certificatePassword: 'senha_criptografada_segura',
        
        notas: [
            { numero: 1042, cliente: 'Vitória Tech Ltda', doc: 'CNPJ 41.203.409/0001-92', prefeitura: 'Vitória - ES', valor: 2500.00, data: 'Hoje, 14:32' },
            { numero: 1041, cliente: 'Clínica Dentária Vila Velha', doc: 'CNPJ 18.232.124/0001-04', prefeitura: 'Vila Velha - ES', valor: 4200.00, data: 'Hoje, 10:15' },
            { numero: 1040, cliente: 'Advocacia Silva & Associados', doc: 'CNPJ 29.309.112/0001-83', prefeitura: 'Serra - ES', valor: 1800.00, data: 'Ontem, 17:40' },
            { numero: 1039, cliente: 'Cafeteria Grão Capixaba', doc: 'CNPJ 03.111.405/0001-11', prefeitura: 'Cariacica - ES', valor: 950.00, data: 'Ontem, 09:20' },
            { numero: 1038, cliente: 'Agência de Turismo Praia Grande', doc: 'CNPJ 33.405.002/0001-55', prefeitura: 'Vitória - ES', valor: 3100.00, data: '03 Jul, 14:10' }
        ],

        filteredNotas() {
            return this.notas.filter(nota => {
                const searchLower = this.searchQuery.toLowerCase().trim();
                const matchesSearch = !searchLower || 
                    nota.cliente.toLowerCase().includes(searchLower) ||
                    nota.doc.toLowerCase().includes(searchLower) ||
                    nota.numero.toString().includes(searchLower);

                const matchesCity = this.selectedCity === 'Todas' || 
                    nota.prefeitura.trim() === this.selectedCity.trim();

                return matchesSearch && matchesCity;
            });
        },

        getTabTitle() {
            switch(this.activeTab) {
                case 'dashboard': return 'Resumo Operacional';
                case 'notas': return 'Notas Fiscais de Serviço';
                case 'conexoes': return 'Canais de Conexão';
                case 'configuracoes': return 'Central de Parâmetros Fiscais';
            }
        },

        getTabSubtitle() {
            switch(this.activeTab) {
                case 'dashboard': return 'Monitore o fluxo fiscal ativo da sua empresa de forma automatizada.';
                case 'notas': return 'Histórico de notas fiscais geradas pelas prefeituras conectadas.';
                case 'conexoes': return 'Conecte gateways de pagamento e canais de disparo de arquivos.';
                case 'configuracoes': return 'Gerencie dados do seu certificado digital A1 e configurações de tributação de ISS.';
            }
        },

        formatCurrency(value) {
            return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
        },

        addToast(message, type = 'success') {
            const id = Date.now();
            this.toasts.push({ id, message, type });
            setTimeout(() => {
                this.removeToast(id);
            }, 4000);
        },

        removeToast(id) {
            this.toasts = this.toasts.filter(t => t.id !== id);
        },

        openDocModal(nota, type) {
            this.selectedNotaModal = nota;
            this.activeModal = type;
        },

        downloadSimulatedDoc() {
            if (!this.selectedNotaModal) return;

            const numeroNota = this.selectedNotaModal.numero;

            if (this.activeModal === 'pdf') {
                const element = document.getElementById('pdf-invoice-container');
                if (!element) {
                    this.addToast('Erro ao capturar o template do PDF.', 'error');
                    return;
                }

                this.addToast('Gerando e preparando download do PDF...', 'info');

                const opt = {
                    margin:       0.3,
                    filename:     `NFSe_Numero_${numeroNota}_NotaFlow.pdf`,
                    image:        { type: 'jpeg', quality: 0.98 },
                    html2canvas:  { scale: 2, useCORS: true },
                    jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
                };

                html2pdf().set(opt).from(element).save()
                    .then(() => {
                        this.addToast('PDF baixado com sucesso!', 'success');
                    })
                    .catch((err) => {
                        console.error(err);
                        this.addToast('Falha ao gerar o arquivo PDF.', 'error');
                    });

                this.activeModal = null;
            } 
            else if (this.activeModal === 'xml') {
                const xmlString = `<?xml version="1.0" encoding="UTF-8"?>
<EnviarLoteRpsEnvio xmlns="http://www.abrasf.org.br/nfse.xsd">
    <LoteRps Id="lote_1" Versao="2.03">
        <NumeroLote>1002</NumeroLote>
        <Cnpj>41203409000192</Cnpj>
        <InscricaoMunicipal>7234812</InscricaoMunicipal>
        <ListaRps>
            <Rps>
                <InfDeclaracaoPrestacaoServico>
                    <Rps>
                        <Numero>${numeroNota + 1204}</Numero>
                        <Serie>1</Serie>
                        <Tipo>1</Tipo>
                    </Rps>
                    <Servico>
                        <Valores>
                            <ValorServicos>${this.selectedNotaModal.valor.toFixed(2)}</ValorServicos>
                        </Valores>
                        <ItemListaServico>${this.fiscalSettings.codigoServico}</ItemListaServico>
                    </Servico>
                    <Prestador>
                        <Cnpj>41203409000192</Cnpj>
                    </Prestador>
                    <Tomador>
                        <RazaoSocial>${this.selectedNotaModal.cliente}</RazaoSocial>
                    </Tomador>
                </InfDeclaracaoPrestacaoServico>
            </Rps>
        </ListaRps>
    </LoteRps>
</EnviarLoteRpsEnvio>`;

                const blob = new Blob([xmlString], { type: 'application/xml' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = `NFSe_LoteRps_	ext{${numeroNota + 1204}}.xml`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);

                this.addToast('XML baixado com sucesso!', 'success');
                this.activeModal = null;
            }
        },

        downloadAsImage() {
            if (!this.selectedNotaModal) return;

            const numeroNota = this.selectedNotaModal.numero;
            const element = document.getElementById('pdf-invoice-container');

            if (!element) {
                this.addToast('Erro ao capturar o template do documento.', 'error');
                return;
            }

            this.addToast('Renderizando imagem da nota fiscal...', 'info');

            html2canvas(element, {
                scale: 3, 
                useCORS: true,
                backgroundColor: '#ffffff'
            }).then(canvas => {
                const link = document.createElement('a');
                link.download = `NFSe_Imagem_${numeroNota}_NotaFlow.png`;
                link.href = canvas.toDataURL('image/png');
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                this.addToast('Imagem PNG baixada com sucesso!', 'success');
                this.activeModal = null;
            }).catch(err => {
                console.error(err);
                this.addToast('Falha ao renderizar imagem da nota.', 'error');
            });
        },

        saveFiscalSettings() {
            this.addToast('Configurações fiscais atualizadas com sucesso!', 'success');
        },

        triggerCertUpload() {
            document.getElementById('cert-upload').click();
        },

        handleCertFile(event) {
            const file = event.target.files[0];
            if (file) {
                this.certificateName = file.name;
                this.addToast(`Certificado '${file.name}' carregado com sucesso!`, 'success');
            }
        },

        toggleIntegration(key) {
            this.integrations[key] = !this.integrations[key];
            const stateName = this.integrations[key] ? 'Ativado' : 'Desativado';
            this.addToast(`Canal ${key.toUpperCase()} ${stateName} com sucesso!`, 'success');
        },

        copyWebhook() {
            const text = 'https://api.notaflow.com/v1/webhooks/a87f23c9';
            const textarea = document.createElement('textarea');
            textarea.value = text;
            document.body.appendChild(textarea);
            textarea.select();
            try {
                document.execCommand('copy');
                this.addToast('Webhook copiado para a área de transferência!', 'success');
            } catch (err) {
                this.addToast('Não foi possível copiar automaticamente.', 'error');
            }
            document.body.removeChild(textarea);
        },

        exportXMLs() {
            const filtered = this.filteredNotas();
            if (filtered.length === 0) {
                this.addToast('Nenhuma nota encontrada para exportar.', 'info');
                return;
            }

            let loteXml = `<?xml version="1.0" encoding="UTF-8"?>\n<LoteAcumuladoNfse>\n`;
            filtered.forEach(nota => {
                loteXml += `  <Nfse Numero="${nota.numero}">\n`;
                loteXml += `    <Cliente>${nota.cliente}</Cliente>\n`;
                loteXml += `    <Valor>${nota.valor}</Valor>
`;
                loteXml += `    <DataEmissao>${nota.data}</DataEmissao>\n`;
                loteXml += `    <Cidade>${nota.prefeitura}</Cidade>\n`;
                loteXml += `  </Nfse>\n`;
            });
            loteXml += `</LoteAcumuladoNfse>`;

            const blob = new Blob([loteXml], { type: 'application/xml' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `Lote_Nfse_Export_NotaFlow.xml`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            this.addToast(`Lote com ${filtered.length} XMLs exportado com sucesso!`, 'success');
        },

        addLog(text, type = 'info') {
            const time = new Date().toLocaleTimeString('pt-BR');
            this.simulationLogs.unshift({ time, text, type });
        },

        startSimulation() {
            if (this.simulating) return;
            
            if (!this.integrations.asaas && !this.integrations.mercadopago) {
                this.addToast('Por favor, ative ao menos um Gateway de Entrada na aba Conexões para iniciar.', 'info');
                return;
            }

            this.simulating = true;
            this.showSimulationLogs = true;
            this.simulationLogs = [];
            this.simulationProgress = 0;

            this.addLog('🔵 Iniciando ambiente de testes de simulação de pagamento...', 'info');

            const clients = [
                { name: 'Hotel Beira Mar Vila Velha', doc: 'CNPJ 21.092.839/0001-23', city: 'Vila Velha - ES', val: 1550.00 },
                { name: 'SaaS Startups Vitória', doc: 'CNPJ 33.123.402/0001-90', city: 'Vitória - ES', val: 2900.00 },
                { name: 'Contabilidade Grande Vitória', doc: 'CNPJ 12.502.930/0001-44', city: 'Cariacica - ES', val: 1200.00 }
            ];
            const chosenClient = clients[Math.floor(Math.random() * clients.length)];

            setTimeout(() => {
                this.simulationProgress = 20;
                const activeGateway = this.integrations.asaas ? 'Asaas' : 'Mercado Pago';
                this.addLog(`🟢 WEBHOOK RECEBIDO: Pagamento via Pix aprovado no gateway ${activeGateway}!`, 'success');
                this.addLog(`👉 Pagador: ${chosenClient.name} | Valor: ${this.formatCurrency(chosenClient.val)}`, 'info');
            }, 1200);

            setTimeout(() => {
                this.simulationProgress = 40;
                this.addLog(`🔑 Decriptando Certificado A1 do banco seguro...`, 'info');
                this.addLog(`✅ Certificado '${this.certificateName}' carregado com sucesso. Assinatura válida!`, 'success');
            }, 2800);

            setTimeout(() => {
                this.simulationProgress = 60;
                this.addLog(`⚙️ Compilando dados do tomador e criando lote RPS (Padrão ABRASF)...`, 'info');
                this.addLog(`📄 XML assinado digitalmente com sucesso sob as regras de ${chosenClient.city}.`, 'success');
            }, 4200);

            setTimeout(() => {
                this.simulationProgress = 80;
                this.addLog(`🛰️ Transmitindo lote de notas para o WebService de ${chosenClient.city}...`, 'info');
            }, 5600);

            setTimeout(() => {
                this.simulationProgress = 100;
                const nextNum = Math.max(...this.notas.map(n => n.numero)) + 1;
                const newNote = {
                    numero: nextNum,
                    cliente: chosenClient.name,
                    doc: chosenClient.doc,
                    prefeitura: chosenClient.city,
                    valor: chosenClient.val,
                    data: 'Agora mesmo'
                };
                this.notas.unshift(newNote);
                this.totalFaturado += chosenClient.val;

                this.addLog(`🎉 NOTA FISCAL EMITIDA COM SUCESSO! Nº ${nextNum}`, 'success');
                
                if (this.integrations.whatsapp) {
                    this.addLog(`💬 Notificação enviada por WhatsApp para o número cadastrado com link do PDF.`, 'success');
                } else {
                    this.addLog(`✉️ Notificação enviada por E-mail para o cliente corporativo com o PDF anexado.`, 'success');
                }
                
                this.addLog(`🏁 Simulação concluída com sucesso.`, 'info');
                this.simulating = false;
                
                this.addToast(`Nova NFSe #${nextNum} emitida com sucesso!`, 'success');
            }, 7500);
        }
    }
}