import 'package:flutter/material.dart';

void main() => runApp(const AreaApp());

class AreaApp extends StatelessWidget {
  const AreaApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(home: const ButtonPage());
}

class ButtonPage extends StatefulWidget {
  const ButtonPage({super.key});

  @override
  State<ButtonPage> createState() => _ButtonPageState();
}

class _ButtonPageState extends State<ButtonPage> {
  int clicks = 0;

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('AREA — POC Flutter')),
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('Interaction minimale : cliquez sur le bouton.'),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () => setState(() => clicks += 1),
                child: const Text('Cliquer'),
              ),
              const SizedBox(height: 16),
              Semantics(liveRegion: true, child: Text('Clics : $clicks')),
            ],
          ),
        ),
      );
}
