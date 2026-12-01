
(function () {
    'use strict';

    var ID = 'stremio_ptbr';
    var KEY_URL = 'stremio_ptbr_url';
    var KEY_LIST = 'stremio_ptbr_list';

    function aviso(msg) {
        if (window.Lampa && Lampa.Noty) {
            Lampa.Noty.show(msg);
        }
    }

    function lista() {
        var dados = Lampa.Storage.get(KEY_LIST, '[]');

        if (typeof dados === 'string') {
            try {
                dados = JSON.parse(dados);
            } catch (e) {
                dados = [];
            }
        }

        return Object.prototype.toString.call(dados) === '[object Array]'
            ? dados : [];
    }

    function salvar(dados) {
        Lampa.Storage.set(KEY_LIST, JSON.stringify(dados));
    }

    function verificarManifesto(url, callback) {
        if (!url || url.indexOf('https://') !== 0 ||
            !/\/manifest\.json(?:\?.*)?$/i.test(url)) {
            aviso('Digite um endereço HTTPS terminado em manifest.json');
            return;
        }

        var rede = new Lampa.Reguest();
        rede.timeout(15000);

        rede.silent(
            url,
            function (resposta) {
                var dados;

                try {
                    dados = typeof resposta === 'string'
                        ? JSON.parse(resposta) : resposta;
                } catch (e) {
                    aviso('O endereço não retornou um JSON válido.');
                    return;
                }

                if (!dados || typeof dados !== 'object' ||
                    (!dados.id && !dados.name)) {
                    aviso('Manifesto inválido: faltam os dados de identificação.');
                    return;
                }

                callback({
                    id: String(dados.id || ''),
                    name: String(dados.name || dados.id || 'Addon'),
                    version: String(dados.version || 'Não informada'),
                    url: url
                });
            },
            function () {
                aviso('Não foi possível acessar o manifesto. Verifique a conexão e o suporte CORS do servidor.');
            },
            false,
            {
                dataType: 'text'
            }
        );
    }

    function adicionar() {
        var url = Lampa.Storage.get(KEY_URL, '');

        verificarManifesto(url, function (addon) {
            var dados = lista();
            var existe = false;
            var i;

            for (i = 0; i < dados.length; i++) {
                if (dados[i].url === addon.url) {
                    dados[i] = addon;
                    existe = true;
                    break;
                }
            }

            if (!existe) dados.push(addon);

            salvar(dados);
            aviso('Manifesto verificado e cadastrado: ' + addon.name);
        });
    }

    function verificarTodos() {
        var dados = lista();

        if (!dados.length) {
            aviso('Nenhum manifesto cadastrado.');
            return;
        }

        var indice = 0;
        var validos = 0;

        function proximo() {
            if (indice >= dados.length) {
                aviso('Verificação concluída. Manifestos válidos: ' + validos);
                return;
            }

            var atual = dados[indice];
            indice++;

            verificarManifesto(atual.url, function (addon) {
                validos++;

                var cadastrados = lista();
                var i;

                for (i = 0; i < cadastrados.length; i++) {
                    if (cadastrados[i].url === addon.url) {
                        cadastrados[i] = addon;
                    }
                }

                salvar(cadastrados);
                proximo();
            });
        }

        proximo();
    }

    function mostrarLista() {
        var dados = lista();
        var texto = 'Addons cadastrados: ' + dados.length;

        for (var i = 0; i < dados.length; i++) {
            texto += ' | ' + dados[i].name +
                ' — versão ' + dados[i].version;
        }

        aviso(texto);
    }

    function apagarLista() {
        salvar([]);
        aviso('Lista de manifestos apagada.');
    }

    function iniciar() {
        if (!window.Lampa ||
            !Lampa.SettingsApi ||
            !Lampa.Storage) return;

        if (Lampa.SettingsApi.getComponent &&
            Lampa.SettingsApi.getComponent(ID)) return;

        Lampa.SettingsApi.addComponent({
            component: ID,
            name: 'Stremio PT-BR',
            icon: '<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 8l6 4-6 4z" fill="currentColor"/></svg>'
        });

        Lampa.SettingsApi.addParam({
            component: ID,
            param: {
                name: KEY_URL,
                type: 'input',
                default: '',
                values: '',
                placeholder: 'https://servidor.com/manifest.json'
            },
            field: {
                name: 'Endereço do manifest.json',
                description: 'Cole o endereço HTTPS do manifesto de um addon autorizado.'
            }
        });

        Lampa.SettingsApi.addParam({
            component: ID,
            param: {
                name: 'stremio_ptbr_add',
                type: 'button'
            },
            field: {
                name: 'Adicionar e verificar manifesto'
            },
            onChange: adicionar
        });

        Lampa.SettingsApi.addParam({
            component: ID,
            param: {
                name: 'stremio_ptbr_check',
                type: 'button'
            },
            field: {
                name: 'Verificar todos os cadastrados'
            },
            onChange: verificarTodos
        });

        Lampa.SettingsApi.addParam({
            component: ID,
            param: {
                name: 'stremio_ptbr_show',
                type: 'button'
            },
            field: {
                name: 'Mostrar lista de addons'
            },
            onChange: mostrarLista
        });

        Lampa.SettingsApi.addParam({
            component: ID,
            param: {
                name: 'stremio_ptbr_delete',
                type: 'button'
            },
            field: {
                name: 'Apagar lista de addons'
            },
            onChange: apagarLista
        });

        Lampa.SettingsApi.addParam({
            component: ID,
            param: {
                name: 'stremio_ptbr_info',
                type: 'static',
                default: true
            },
            field: {
                name: 'Informação',
                description: 'Este plugin verifica manifestos e guarda seus dados. Não importa catálogos nem reproduz vídeos.'
            }
        });

        aviso('Stremio PT-BR carregado.');
    }

    if (window.appready) {
        iniciar();
    } else if (window.Lampa && Lampa.Listener) {
        Lampa.Listener.follow('app', function (evento) {
            if (evento.type === 'ready') iniciar();
        });
    }
})();
