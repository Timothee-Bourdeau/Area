import 'package:flutter/material.dart';

void main() => runApp(const AreaApp());

class Workflow { Workflow(this.id, this.name, this.enabled); final int id; final String name; bool enabled; }

class AreaApp extends StatelessWidget {
  const AreaApp({super.key});
  @override Widget build(BuildContext context) => MaterialApp(home: const WorkflowPage());
}

class WorkflowPage extends StatefulWidget { const WorkflowPage({super.key}); @override State<WorkflowPage> createState() => _WorkflowPageState(); }
class _WorkflowPageState extends State<WorkflowPage> {
  final search = TextEditingController();
  final workflows = List.generate(100, (i) => Workflow(i + 1, 'Workflow ${i + 1}', i.isEven));
  bool french = true;
  bool failed = false;
  @override Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('AREA — Workflows')), body: Column(children: [
    Row(children: [TextButton(onPressed: () => setState(() => french = !french), child: const Text('FR / EN')), TextButton(onPressed: () => setState(() => failed = !failed), child: const Text('Network'))]),
    if (failed) Text(french ? 'Erreur de chargement' : 'Loading error', semanticsLabel: 'network-error') else ...[
      Text('${workflows.where((x) => x.name.toLowerCase().contains(search.text.toLowerCase())).length} ${french ? 'résultats' : 'results'}'),
      TextField(controller: search, decoration: InputDecoration(labelText: french ? 'Rechercher' : 'Search'), onChanged: (_) => setState(() {})),
      Expanded(child: ListView(children: workflows.where((x) => x.name.toLowerCase().contains(search.text.toLowerCase())).map((x) => SwitchListTile(title: Text(x.name), value: x.enabled, onChanged: (v) => setState(() => x.enabled = v))).toList())),
    ],
  ]));
}
