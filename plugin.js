
(function () {
    'use strict';

    if (typeof Lampa === 'undefined' || !Lampa.SettingsApi) {
        return;
    }

    var COMPONENT = 'stremio_ptbr';
    var STORAGE_KEY = 'stremio_ptbr_addons';

    function aviso(texto) {
        if (Lampa.Noty && Lampa.Noty.show) {
            Lampa.Noty.show(texto);
        } else {
            console.log('[Stremio PT-BR] ' + texto);
        }
    }

    function carregar() {
        try {
            var dados = Lampa.Storage.get(STORAGE_KEY);
            return Array.isArray(dados) ? dados : [];
        } catch (e) {
            return [];
        }
    }

    function salvar(lista) {
        Lampa.Storage.set(STORAGE_KEY, lista);
    }

    function adicionar(url) {
        url = String(url || '').trim();

        if (!/^https:\/\/.+\/manifest\.json(?:[?#].*)?$/i.test(url)) {
            aviso('Informe uma URL HTTPS válida terminada em manifest.json.');
            return;
        }

        var lista = carregar();

        for (var i = 0; i < lista.length; i++) {
            if (lista[i].url === url) {
                aviso('Este addon já está cadastrado.');
                return;
            }
        }

        lista.push({
            url: url,
            nome: 'Addon não verificado',
            versao: '?'
        });

        salvar(lista);
        aviso('Addon cadastrado com sucesso.');
    }

    function removerTodos() {
        salvar([]);
        aviso('Lista de addons apagada.');
    }

    function verificar(url, callback) {
        var xhr = new XMLHttpRequest();

        xhr.open('GET', url, true);
        xhr.timeout = 15000;

        xhr.onload = function () {
            if (xhr.status < 200 || xhr.status >= 300) {
                callback('Erro HTTP ' + xhr.status);
                return;
            }

            try {
                var manifesto = JSON.parse(xhr.responseText);

                if (!manifesto.id || !manifesto.name) {
                    callback('Manifesto inválido');
                    return;
                }

                callback(null, {
                    nome: manifesto.name,
                    versao: manifesto.version || '?',
                    recursos: manifesto.resources || []
                });
            } catch (e) {
                callback('Não foi possível interpretar o JSON.');
            }
        };

        xhr.onerror = function () {
            callback('Falha de rede ou bloqueio CORS.');
        };

        xhr.ontimeout = function () {
            callback('Tempo de consulta esgotado.');
        };

        xhr.send();
    }

    function verificarTodos() {
        var lista = carregar();

        if (!lista.length) {
            aviso('Cadastre um addon primeiro.');
            return;
        }

        var pendentes = lista.length;
        var validos = 0;

        lista.forEach(function (addon, indice) {
            verificar(addon.url, function (erro, dados) {
                if (!erro && dados) {
                    lista[indice].nome = dados.nome;
                    lista[indice].versao = dados.versao;
                    lista[indice].recursos = dados.recursos;
                    validos++;
                } else {
                    lista[indice].erro = erro;
                }

                pendentes--;

                if (pendentes === 0) {
                    salvar(lista);
                    aviso(validos + ' de ' + lista.length +
                        ' addons verificados.');
                }
            });
        });
    }

    Lampa.SettingsApi.addComponent({
        component: COMPONENT,
        name: 'Stremio PT-BR'
    });

    Lampa.SettingsApi.addParam({
        component: COMPONENT,
        param: {
            name: 'stremio_ptbr_url',
            type: 'input',
            values: '',
            default: ''
        },
        field: {
            name: 'Endereço manifest.json',
            description: 'Cole o endereço HTTPS do addon.'
        },
        onChange: function (value) {
            Lampa.Storage.set('stremio_ptbr_url_temp', value);
        }
    });

    Lampa.SettingsApi.addParam({
        component: COMPONENT,
        param: {
            name: 'stremio_ptbr_add',
            type: 'button'
        },
        field: {
            name: 'Adicionar addon'
        },
        onClick: function () {
            adicionar(
                Lampa.Storage.get('stremio_ptbr_url_temp') || ''
            );
        }
    });

    Lampa.SettingsApi.addParam({
        component: COMPONENT,
        param: {
            name: 'stremio_ptbr_verify',
            type: 'button'
        },
        field: {
            name: 'Verificar addons cadastrados'
        },
        onClick: verificarTodos
    });

    Lampa.SettingsApi.addParam({
        component: COMPONENT,
        param: {
            name: 'stremio_ptbr_clear',
            type: 'button'
        },
        field: {
            name: 'Apagar todos os addons'
        },
        onClick: removerTodos
    });

    Lampa.SettingsApi.addParam({
        component: COMPONENT,
        param: {
            name: 'stremio_ptbr_info',
            type: 'static'
        },
        field: {
            name: 'Informações',
            value: 'Gerenciador de manifestos Stremio. Consulta dados declarados pelos addons. Não importa catálogos nem reproduz streams. O servidor precisa permitir CORS.'
        }
    });

    aviso('Stremio PT-BR carregado.');
})();

