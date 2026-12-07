import copy
import json
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from iron_man_desk.config import DEFAULT, validate_config
from iron_man_desk.server import DeskServer


class ConfigTests(unittest.TestCase):
    def test_rejects_invalid_geometry(self):
        for corners in ([[[0,0]]]*4, [[0,0],[1,1],[1,0],[0,1]], [[0,0],[1,0],[1,float('nan')],[0,1]], [[0,0],[0,0],[0,0],[0,0]]):
            with self.assertRaises(ValueError):
                validate_config({"corners": corners, "align": True})

    def test_accepts_perspective(self):
        value = {"corners": [[.1,.2],[.9,.1],[.8,.9],[.2,.8]], "align": False}
        self.assertEqual(validate_config(value), value)


class APITests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.server = DeskServer(('127.0.0.1', 0), self.directory.name)
        self.thread = threading.Thread(target=self.server.serve_forever)
        self.thread.start()
        self.url = f'http://127.0.0.1:{self.server.server_port}'

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()
        self.directory.cleanup()

    def put(self, value, origin=None):
        headers = {'Content-Type': 'application/json'}
        if origin:
            headers['Origin'] = origin
        return urllib.request.urlopen(urllib.request.Request(self.url+'/api/config', json.dumps(value).encode(), headers, method='PUT'))

    def test_save_reload_and_static_pages(self):
        config = copy.deepcopy(DEFAULT)
        config['corners'][0] = [.15,.12]
        with self.put(config) as r:
            self.assertEqual(r.status, 200)
        # Restart the backend and verify the persisted configuration is reloaded.
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()
        self.server = DeskServer(('127.0.0.1', 0), self.directory.name)
        self.thread = threading.Thread(target=self.server.serve_forever)
        self.thread.start()
        self.url = f'http://127.0.0.1:{self.server.server_port}'
        for path in ('/', '/settings', '/settings.js', '/geometry.js', '/api/status'):
            with urllib.request.urlopen(self.url+path) as r:
                self.assertEqual(r.status, 200)
        with urllib.request.urlopen(self.url+'/api/config') as r:
            self.assertEqual(json.load(r), config)
        from pathlib import Path
        self.assertEqual(json.loads((Path(self.directory.name)/'config.json').read_text()), config)

    def test_rejects_bad_config_and_cross_origin_writes(self):
        for config, origin, code in (({}, None, 400), (DEFAULT, 'https://other.example', 403)):
            with self.assertRaises(urllib.error.HTTPError) as error:
                self.put(config, origin)
            self.assertEqual(error.exception.code, code)
        with urllib.request.urlopen(self.url+'/api/config') as r:
            self.assertEqual(json.load(r), DEFAULT)
